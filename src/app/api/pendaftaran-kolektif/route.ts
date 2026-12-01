import { NextRequest, NextResponse } from "next/server";
import { appendRows, readSheet } from "@/lib/google-sheets";

type PesertaInput = {
  nama: string;
  lomba: string;
  kategori: string;
  anggota?: string[];
};

type BodyInput = {
  desa: string;
  namaOfisial: string;
  whatsapp?: string;
  peserta: PesertaInput[];
};

const SHEET_RANGE = "Pendaftaran!A:K";

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getSumber(kategori: string) {
  // Mapping internal, tidak ditampilkan kepada pengisi formulir.
  return kategori.toLowerCase().includes("caberawit") ? "Caberawit" : "Mumi";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BodyInput;

    const desa = String(body.desa ?? "").trim();
    const namaOfisial = String(body.namaOfisial ?? "").trim();
    const whatsapp = String(body.whatsapp ?? "").trim();
    const peserta = Array.isArray(body.peserta) ? body.peserta : [];

    if (!desa || !namaOfisial) {
      return NextResponse.json(
        { message: "Nama desa dan Official/PJ Desa wajib diisi." },
        { status: 400 },
      );
    }

    if (!peserta.length) {
      return NextResponse.json(
        { message: "Tidak ada peserta yang didaftarkan." },
        { status: 400 },
      );
    }

    // Validasi setiap peserta
    const pesertaValid: PesertaInput[] = [];

    for (const item of peserta) {
      const nama = String(item?.nama ?? "").trim();
      const lomba = String(item?.lomba ?? "").trim();
      const kategori = String(item?.kategori ?? "").trim();

      if (!nama || !lomba || !kategori) {
        return NextResponse.json(
          {
            message:
              "Nama peserta, cabang lomba, dan kategori wajib dilengkapi.",
          },
          { status: 400 },
        );
      }

      pesertaValid.push({
        nama,
        lomba,
        kategori,
        anggota: Array.isArray(item.anggota)
          ? item.anggota.map((name) => String(name).trim()).filter(Boolean)
          : [],
      });
    }

    // Cegah nama yang sama mendaftar cabang yang sama dalam satu submit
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

    // Cek data pendaftaran yang sudah ada di Sheet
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
      const sumber = getSumber(item.kategori);

      // Anggota Video Moment disimpan pada kolom catatan.
      const catatan = item.anggota?.length
        ? `Anggota Tim: ${item.anggota.join(", ")}`
        : "";

      return [
        id,
        item.nama,
        sumber,
        item.lomba,
        namaOfisial,
        item.kategori,
        desa,
        waktu,
        "Terdaftar",
        catatan,
        whatsapp,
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
            nama: item.nama,
            lomba: item.lomba,
            kategori: item.kategori,
          })),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error pendaftaran kolektif:", error);

    return NextResponse.json(
      { message: "Pendaftaran kolektif gagal disimpan." },
      { status: 500 },
    );
  }
}
