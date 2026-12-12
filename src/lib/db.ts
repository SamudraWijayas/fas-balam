import mysql from "mysql2/promise";

export const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: "ppgbdl",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export type Generus = {
  id: string;
  nama: string;
  foto: string | null;
};

export async function searchPeserta(keyword: string): Promise<Generus[]> {
  const [rows] = await db.execute(
    `SELECT id, nama, foto
     FROM Generus
     WHERE nama LIKE ?
     LIMIT 20`,
    [`%${keyword}%`],
  );

  return (rows as Array<{ id: string | number; nama: string; foto: string | null }>).map(
    (row) => ({
      ...row,
      id: String(row.id),
    }),
  );
}

export async function getGenerusByIds(ids: string[]): Promise<Generus[]> {
  if (!ids.length) return [];

  const placeholders = ids.map(() => "?").join(", ");

  const [rows] = await db.execute(
    `SELECT id, nama, foto
     FROM Generus
     WHERE id IN (${placeholders})`,
    ids,
  );

  return (rows as Array<{ id: string | number; nama: string; foto: string | null }>).map(
    (row) => ({
      ...row,
      id: String(row.id),
    }),
  );
}
