"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Opsi = {
  kategori: string;
  lomba: string;
  totalPeserta: number;
};

type Peserta = {
  urutan: number;
  nama: string;
  sumber: string;
  lomba: string;
  kategori: string;
  waktu: string;
};

export default function UndianPage() {
  const [opsi, setOpsi] = useState<Opsi[]>([]);
  const [kategori, setKategori] = useState("");
  const [lomba, setLomba] = useState("");
  const [hasil, setHasil] = useState<Peserta[]>([]);
  const [loading, setLoading] = useState(true);
  const [mengundi, setMengundi] = useState(false);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [opsiRes, hasilRes] = await Promise.all([
          fetch("/api/undian/opsi"),
          fetch("/api/undian"),
        ]);

        const opsiData = await opsiRes.json();
        const hasilData = await hasilRes.json();

        if (!opsiRes.ok) {
          throw new Error(opsiData.message || "Gagal mengambil pilihan");
        }

        if (!hasilRes.ok) {
          throw new Error(hasilData.message || "Gagal mengambil hasil");
        }

        setOpsi(opsiData.data || []);
        setHasil(hasilData.data || []);
      } catch (error) {
        setPesan(error instanceof Error ? error.message : "Terjadi kesalahan");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const kategoriList = Array.from(new Set(opsi.map((item) => item.kategori)));

  const lombaList = opsi
    .filter((item) => item.kategori === kategori)
    .map((item) => item.lomba);

  const pilihan = opsi.find(
    (item) => item.kategori === kategori && item.lomba === lomba,
  );

  const hasilTerpilih = hasil
    .filter(
      (item) =>
        item.kategori.toLowerCase() === kategori.toLowerCase() &&
        item.lomba.toLowerCase() === lomba.toLowerCase(),
    )
    .sort((a, b) => Number(a.urutan) - Number(b.urutan));

  const sudahDiundi = hasilTerpilih.length > 0;

  async function mulaiUndian() {
    if (!kategori || !lomba) {
      setPesan("Pilih kategori dan cabang lomba terlebih dahulu");
      setSukses(false);
      return;
    }

    setMengundi(true);
    setPesan("");
    setSukses(false);

    try {
      const response = await fetch("/api/undian", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ kategori, lomba }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Undian gagal dilakukan");
      }

      setHasil((prev) => [...prev, ...result.data]);
      setPesan(result.message);
      setSukses(true);
    } catch (error) {
      setPesan(
        error instanceof Error ? error.message : "Undian gagal dilakukan",
      );
    } finally {
      setMengundi(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/"
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-amber-50"
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>

          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Undian Urutan Tampil
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Pengacakan urutan tampil peserta perlombaan
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Pilih Undian</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">
            Tentukan kategori dan cabang lomba yang akan diundi.
          </p>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Memuat data...
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Kategori
                </label>
                <select
                  value={kategori}
                  onChange={(e) => {
                    setKategori(e.target.value);
                    setLomba("");
                    setPesan("");
                  }}
                  className={inputClass}
                >
                  <option value="">Pilih kategori</option>
                  {kategoriList.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Cabang Lomba
                </label>
                <select
                  value={lomba}
                  onChange={(e) => {
                    setLomba(e.target.value);
                    setPesan("");
                  }}
                  disabled={!kategori}
                  className={inputClass}
                >
                  <option value="">Pilih cabang lomba</option>
                  {lombaList.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {pilihan && (
            <div className="mt-5 rounded-xl bg-amber-50 p-4">
              <p className="text-sm text-amber-900">Jumlah peserta terdaftar</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-700">
                {pilihan.totalPeserta} Peserta
              </p>
            </div>
          )}

          {pesan && (
            <div
              className={`mt-5 rounded-xl border p-4 text-sm ${
                sukses
                  ? "border-green-200 bg-green-50 text-green-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {pesan}
            </div>
          )}

          <button
            onClick={mulaiUndian}
            disabled={loading || mengundi || !kategori || !lomba || sudahDiundi}
            className="mt-6 flex w-full items-center justify-center rounded-xl bg-amber-500 px-5 py-4 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mengundi
              ? "Sedang Mengundi..."
              : sudahDiundi
                ? "Undian Sudah Dilakukan"
                : "Mulai Undian"}
          </button>
        </section>

        {sudahDiundi && (
          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900">Hasil Undian</h2>
              <p className="mt-1 text-sm text-slate-500">
                {kategori} — {lomba}
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {hasilTerpilih.map((item) => (
                <div
                  key={`${item.urutan}-${item.nama}`}
                  className="flex items-center gap-4 px-6 py-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-lg font-extrabold text-amber-700">
                    {item.urutan}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {item.nama}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{item.sumber}</p>
                  </div>

                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                    Urutan {item.urutan}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
