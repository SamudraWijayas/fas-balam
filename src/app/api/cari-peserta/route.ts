import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { searchPeserta } from "@/lib/db";

export async function GET(req: NextRequest) {
  await connection();

  try {
    const keyword = req.nextUrl.searchParams.get("q")?.trim() || "";

    if (keyword.length < 2) {
      return NextResponse.json({ data: [] });
    }

    const [mumi, caberawit] = await Promise.all([
      searchPeserta(keyword, "mumi"),
      searchPeserta(keyword, "caberawit"),
    ]);

    const data = [
      ...mumi.map((item) => ({
        nama: item.nama,
        foto: item.foto,
        sumber: "Mumi",
      })),
      ...caberawit.map((item) => ({
        nama: item.nama,
        foto: item.foto,
        sumber: "Caberawit",
      })),
    ];

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error mencari peserta:", error);

    return NextResponse.json(
      { message: "Gagal mencari peserta" },
      { status: 500 },
    );
  }
}
