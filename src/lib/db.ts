import mysql from "mysql2/promise";

export const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: "ppg",
});

export async function searchPeserta(
  keyword: string,
  sumber: "mumi" | "caberawit",
) {
  const table = sumber === "mumi" ? "Mumi" : "Caberawit";

  const [rows] = await db.execute(
    `SELECT nama, foto FROM \`${table}\` WHERE nama LIKE ? LIMIT 20`,
    [`%${keyword}%`],
  );

  return rows as { nama: string; foto: string | null }[];
}
