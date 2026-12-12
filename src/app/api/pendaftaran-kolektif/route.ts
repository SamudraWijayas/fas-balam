import { NextRequest, NextResponse } from "next/server";
import { appendRows, readSheet } from "@/lib/google-sheets";
import { getGenerusByIds } from "@/lib/db";

type AnggotaInput = {
  id: string;
  nama?: string;
  sumber?: string;
  foto?: string;
};

type PesertaInput = {
  id: string;
  nama?: string;
  sumber?: string;
  foto?: string;
  lomba: string;
  kategori: string;
  anggota?: AnggotaInput[];
};

type BodyInput = {
  desa: string;
  namaOfisial: string;
  whatsapp?: string;
  peserta: PesertaInput[];
};

const SHEET_RANGE = "Pendaftaran!A:L";
const MAX_PESERTA = 100;

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function sanitizeSheetValue(value: unknown): string {
  const result = String(value ?? "").trim();

  // Mencegah input dianggap sebagai formula spreadsheet.
  return /^[=+\-@\t\r]/.test(result) ? `'${result}` : result;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BodyInput;

    const desa = String(body?.desa ?? "").trim();
    const namaOfisial = String(body?.namaOfisial ?? "").trim();
    const whatsapp = String(body?.whatsapp ?? "").trim();
    const peserta = Array.isArray(body?.peserta) ? body.peserta : [];

    if (!desa || !namaOfisial) {
      return NextResponse.json(
        { message: "Nama desa dan Official/PJ Desa wajib diisi." },
        { status: 400 },
      );
    }

    if (desa.length > 150 || namaOfisial.length > 150) {
      return NextResponse.json(
        { message: "Nama desa atau nama ofisial terlalu panjang." },
        { status: 400 },
      );
    }

    if (whatsapp.length > 25) {
      return NextResponse.json(
        { message: "Nomor WhatsApp terlalu panjang." },
        { status: 400 },
      );
    }

    if (!peserta.length) {
      return NextResponse.json(
        { message: "Tidak ada peserta yang didaftarkan." },
        { status: 400 },
      );
    }

    if (peserta.length > MAX_PESERTA) {
      return NextResponse.json(
        { message: `Maksimal ${MAX_PESERTA} peserta dalam satu pendaftaran.` },
        { status: 400 },
      );
    }

    // Validasi struktur peserta.
    for (const item of peserta) {
      if (
        !item ||
        typeof item !== "object" ||
        (typeof item.id !== "string" && typeof item.id !== "number") ||
        !String(item.id).trim() ||
        typeof item.lomba !== "string" ||
        typeof item.kategori !== "string"
      ) {
        return NextResponse.json(
          { message: "Data peserta tidak valid." },
          { status: 400 },
        );
      }

      if (item.lomba.trim().length > 150 || item.kategori.trim().length > 150) {
        return NextResponse.json(
          { message: "Nama lomba atau kategori terlalu panjang." },
          { status: 400 },
        );
      }
    }

    // Ambil identitas peserta dan anggota tim langsung dari database.
    const pesertaIds = peserta.map((item) => String(item.id).trim());

    if (new Set(pesertaIds).size !== peserta.length) {
      return NextResponse.json(
        { message: "Terdapat peserta yang dipilih lebih dari satu kali." },
        { status: 409 },
      );
    }

    const anggotaIds = peserta.flatMap((item) =>
      Array.isArray(item.anggota)
        ? item.anggota
            .filter(
              (member) =>
                member &&
                typeof member === "object" &&
                (typeof member.id === "string" || typeof member.id === "number") &&
                Boolean(String(member.id).trim()),
            )
            .map((member) => String(member.id).trim())
        : [],
    );

    const allIds = [...new Set([...pesertaIds, ...anggotaIds])];
    const generusList = await getGenerusByIds(allIds);

    if (generusList.length !== allIds.length) {
      return NextResponse.json(
        { message: "Ada peserta yang tidak ditemukan di database Generus." },
        { status: 400 },
      );
    }

    const generusMap = new Map(
      generusList.map((item) => [String(item.id), item]),
    );

    // Bangun data berdasarkan database, bukan input frontend.
    const pesertaValid = peserta.map((item) => {
      const generus = generusMap.get(String(item.id).trim());

      if (!generus) {
        throw new Error("Data Generus tidak ditemukan.");
      }

      const lomba = item.lomba.trim();
      const kategori = item.kategori.trim();

      const anggota = Array.isArray(item.anggota)
        ? item.anggota
            .filter(
              (member) =>
                member &&
                typeof member === "object" &&
                (typeof member.id === "string" || typeof member.id === "number") &&
                Boolean(String(member.id).trim()),
            )
            .map((member) => {
              const anggotaGenerus = generusMap.get(String(member.id).trim());

              if (!anggotaGenerus) {
                throw new Error(
                  `Anggota tim ${member.id} tidak ditemukan di database.`,
                );
              }

              return {
                id: anggotaGenerus.id,
                nama: anggotaGenerus.nama,
                sumber: "Generus",
                foto: anggotaGenerus.foto || "",
              };
            })
        : [];

      return {
        id: generus.id,
        nama: generus.nama,
        sumber: "Generus",
        foto: generus.foto || "",
        lomba,
        kategori,
        anggota,
      };
    });

    // Cegah nama yang sama mendaftar lomba yang sama.
    const submittedKeys = new Set<string>();

    for (const item of pesertaValid) {
      const key = `${normalize(desa)}|${normalize(item.lomba)}|${normalize(item.nama)}`;

      if (submittedKeys.has(key)) {
        return NextResponse.json(
          {
            message: `${item.nama} tercantum lebih dari satu kali pada lomba ${item.lomba}.`,
          },
          { status: 409 },
        );
      }

      submittedKeys.add(key);
    }

    // Periksa data yang sudah ada di Google Sheets.
    const rows = await readSheet(SHEET_RANGE);
    const existing = rows.slice(1);

    const duplicate = pesertaValid.find((item) =>
      existing.some(
        (row) =>
          normalize(row[1]) === normalize(item.nama) &&
          normalize(row[3]) === normalize(item.lomba) &&
          normalize(row[6]) === normalize(desa),
      ),
    );

    if (duplicate) {
      return NextResponse.json(
        {
          message: `${duplicate.nama} dari desa ${desa} sudah terdaftar pada lomba ${duplicate.lomba}.`,
        },
        { status: 409 },
      );
    }

    const waktu = new Date().toISOString();

    const newRows = pesertaValid.map((item) => {
      const id = crypto.randomUUID();

      const catatan = item.anggota.length
        ? `Anggota Tim: ${item.anggota
            .map(
              (member) =>
                `${member.nama} (Generus) - ${member.foto || "Tidak ada foto"}`,
            )
            .join("; ")}`
        : "";

      return [
        id,
        sanitizeSheetValue(item.nama),
        "Generus",
        sanitizeSheetValue(item.lomba),
        sanitizeSheetValue(namaOfisial),
        sanitizeSheetValue(item.kategori),
        sanitizeSheetValue(desa),
        waktu,
        "Terdaftar",
        sanitizeSheetValue(catatan),
        sanitizeSheetValue(item.foto),
        sanitizeSheetValue(whatsapp),
      ];
    });

    await appendRows(SHEET_RANGE, newRows);

    return NextResponse.json(
      {
        message: "Pendaftaran kolektif berhasil disimpan.",
        data: {
          desa,
          namaOfisial,
          totalPeserta: newRows.length,
          peserta: pesertaValid.map((item) => ({
            id: item.id,
            nama: item.nama,
            lomba: item.lomba,
            kategori: item.kategori,
            foto: item.foto,
          })),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error pendaftaran kolektif:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error && error.message.includes("tidak ditemukan")
            ? error.message
            : "Pendaftaran kolektif gagal disimpan.",
      },
      {
        status:
          error instanceof Error && error.message.includes("tidak ditemukan")
            ? 400
            : 500,
      },
    );
  }
}
