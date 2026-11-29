import { NextRequest, NextResponse } from "next/server";
import { appendRows, readSheet } from "@/lib/google-sheets";
import { shuffle } from "@/lib/lottery";

// GET: Mengambil hasil undian
export async function GET() {
  try {
    const rows = await readSheet("Undian!A:F");

    return NextResponse.json({
      data: rows.slice(1).map((row) => ({
        urutan: row[0] || "",
        nama: row[1] || "",
        sumber: row[2] || "",
        lomba: row[3] || "",
        kategori: row[4] || "",
        waktu: row[5] || "",
      })),
    });
  } catch (error) {
    console.error("Error mengambil hasil undian:", error);

    return NextResponse.json(
      { message: "Gagal mengambil hasil undian" },
      { status: 500 },
    );
  }
}

// POST: Mengundi urutan tampil peserta
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const kategori = String(body.kategori || "").trim();
    const lomba = String(body.lomba || "").trim();

    if (!kategori || !lomba) {
      return NextResponse.json(
        { message: "Kategori dan cabang lomba wajib dipilih" },
        { status: 400 },
      );
    }

    // Ambil hasil undian sebelumnya
    const hasilLama = await readSheet("Undian!A:F");

    // Cegah undian ulang untuk kategori dan cabang yang sama
    const sudahDiundi = hasilLama
      .slice(1)
      .some(
        (row) =>
          String(row[3] || "").trim() === lomba &&
          String(row[4] || "").trim() === kategori,
      );

    if (sudahDiundi) {
      return NextResponse.json(
        {
          message: "Kategori dan cabang lomba ini sudah pernah diundi",
        },
        { status: 409 },
      );
    }

    // Ambil data pendaftaran
    const pendaftaran = await readSheet("Pendaftaran!A:J");

    // Filter peserta berdasarkan kategori dan cabang lomba
    const peserta = pendaftaran
      .slice(1)
      .filter((row) => {
        const nama = String(row[1] || "").trim();
        const cabang = String(row[3] || "").trim();
        const kategoriPeserta = String(row[5] || "").trim();

        return (
          nama &&
          cabang.toLowerCase() === lomba.toLowerCase() &&
          kategoriPeserta.toLowerCase() === kategori.toLowerCase()
        );
      })
      .map((row) => ({
        nama: String(row[1]).trim(),
        sumber: String(row[2] || "").trim(),
      }));

    if (peserta.length === 0) {
      return NextResponse.json(
        {
          message: "Tidak ada peserta untuk kategori dan cabang lomba tersebut",
        },
        { status: 404 },
      );
    }

    // Acak urutan peserta
    const hasil = shuffle(peserta);

    const waktu = new Date().toISOString();

    // Siapkan data untuk Google Sheets
    const values = hasil.map((item, index) => [
      index + 1,
      item.nama,
      item.sumber,
      lomba,
      kategori,
      waktu,
    ]);

    // Simpan hasil undian
    await appendRows("Undian!A:F", values);

    return NextResponse.json({
      message: "Undian berhasil dilakukan",
      kategori,
      lomba,
      totalPeserta: hasil.length,
      data: values.map((row) => ({
        urutan: row[0],
        nama: row[1],
        sumber: row[2],
        lomba: row[3],
        kategori: row[4],
        waktu: row[5],
      })),
    });
  } catch (error) {
    console.error("Error melakukan undian:", error);

    return NextResponse.json(
      { message: "Undian gagal dilakukan" },
      { status: 500 },
    );
  }
}
