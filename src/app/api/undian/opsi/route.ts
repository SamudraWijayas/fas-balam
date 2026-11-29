import { NextResponse } from "next/server";
import { readSheet } from "@/lib/google-sheets";

export async function GET() {
  try {
    const rows = await readSheet("Pendaftaran!A:J");

    const kombinasi = new Map<
      string,
      { kategori: string; lomba: string; totalPeserta: number }
    >();

    for (const row of rows.slice(1)) {
      const nama = String(row[1] || "").trim();
      const lomba = String(row[3] || "").trim();
      const kategori = String(row[5] || "").trim();

      if (!nama || !lomba || !kategori) continue;

      const key = `${kategori.toLowerCase()}|${lomba.toLowerCase()}`;
      const existing = kombinasi.get(key);

      if (existing) {
        existing.totalPeserta++;
      } else {
        kombinasi.set(key, {
          kategori,
          lomba,
          totalPeserta: 1,
        });
      }
    }

    return NextResponse.json({
      data: Array.from(kombinasi.values()),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Gagal mengambil pilihan undian" },
      { status: 500 },
    );
  }
}
