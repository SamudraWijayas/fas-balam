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

    if (keyword.length > 100) {
      return NextResponse.json(
        { message: "Kata pencarian terlalu panjang." },
        { status: 400 },
      );
    }

    const generus = await searchPeserta(keyword);

    const data = generus.map((item) => ({
      id: item.id,
      nama: item.nama,
      foto: item.foto || "",
      sumber: "Generus",
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error mencari peserta:", error);

    return NextResponse.json(
      { message: "Gagal mencari peserta" },
      { status: 500 },
    );
  }
}
