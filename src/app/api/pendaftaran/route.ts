import { NextRequest, NextResponse } from "next/server";
import { appendRows, readSheet } from "@/lib/google-sheets";
import { lomba } from "@/lib/lomba";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const nama = String(body.nama || "").trim();
    const sumber = String(body.sumber || "").trim();
    const foto = String(body.foto || "").trim();
    const namaLomba = String(body.lomba || "").trim();
    const namaOfisial = String(body.namaOfisial || "").trim();
    const kategori = String(body.kategori || "").trim();
    const desa = String(body.desa || "").trim();

    if (!nama || !sumber || !namaLomba || !namaOfisial || !kategori || !desa) {
      return NextResponse.json(
        { message: "Semua kolom wajib diisi" },
        { status: 400 },
      );
    }

    if (!["Mumi", "Caberawit"].includes(sumber)) {
      return NextResponse.json(
        { message: "Sumber peserta tidak valid" },
        { status: 400 },
      );
    }

    if (!lomba.includes(namaLomba)) {
      return NextResponse.json(
        { message: "Pilihan lomba tidak valid" },
        { status: 400 },
      );
    }

    const rows = await readSheet("Pendaftaran!A:K");

    // Cegah peserta mendaftar lomba yang sama dua kali.
    const duplicate = rows
      .slice(1)
      .some(
        (row) =>
          String(row[1]).toLowerCase() === nama.toLowerCase() &&
          String(row[2]).toLowerCase() === sumber.toLowerCase() &&
          String(row[3]).toLowerCase() === namaLomba.toLowerCase(),
      );

    if (duplicate) {
      return NextResponse.json(
        { message: "Peserta sudah terdaftar pada lomba tersebut" },
        { status: 409 },
      );
    }

    const id = crypto.randomUUID();

    await appendRows("Pendaftaran!A:K", [
      [
        id,
        nama,
        sumber,
        namaLomba,
        namaOfisial,
        kategori,
        desa,
        new Date().toISOString(),
        "Terdaftar",
        "",
        foto,
      ],
    ]);

    return NextResponse.json({
      message: "Pendaftaran berhasil",
    });
  } catch (error) {
    console.error("Error pendaftaran:", error);

    return NextResponse.json(
      { message: "Pendaftaran gagal disimpan" },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const rows = await readSheet("Pendaftaran!A:K");

    return NextResponse.json({
      data: rows.slice(1).map((row) => ({
        id: row[0] || "",
        nama: row[1] || "",
        sumber: row[2] || "",
        lomba: row[3] || "",
        namaOfisial: row[4] || "",
        kategori: row[5] || "",
        desa: row[6] || "",
        waktu: row[7] || "",
        status: row[8] || "",
        catatan: row[9] || "",
        foto: row[10] || "",
      })),
    });
  } catch (error) {
    console.error("Error mengambil pendaftaran:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data pendaftaran" },
      { status: 500 },
    );
  }
}
