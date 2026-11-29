"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { listDesa } from "@/lib/desa";

type Peserta = {
  id: string;
  nama: string;
  sumber: string;
  lomba: string;
  namaOfisial: string;
  kategori: string;
  desa: string;
  waktu: string;
  status: string;
  catatan: string;
};

export default function PesertaPage() {
  const [data, setData] = useState<Peserta[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [filterSumber, setFilterSumber] = useState("Semua");
  const [filterDesa, setFilterDesa] = useState("Semua");

  useEffect(() => {
    async function getPeserta() {
      try {
        const response = await fetch("/api/pendaftaran");
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Gagal mengambil data");
        }

        setData(result.data || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    getPeserta();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const search = keyword.toLowerCase();

      const cocokKeyword =
        item.nama.toLowerCase().includes(search) ||
        item.namaOfisial.toLowerCase().includes(search) ||
        item.lomba.toLowerCase().includes(search) ||
        item.desa.toLowerCase().includes(search);

      const cocokSumber =
        filterSumber === "Semua" || item.sumber === filterSumber;

      const cocokDesa =
        filterDesa === "Semua" ||
        item.desa.toLowerCase() === filterDesa.toLowerCase();

      return cocokKeyword && cocokSumber && cocokDesa;
    });
  }, [data, keyword, filterSumber, filterDesa]);

  const totalMumi = data.filter((item) => item.sumber === "Mumi").length;
  const totalCaberawit = data.filter(
    (item) => item.sumber === "Caberawit",
  ).length;

  function formatTanggal(value: string) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              aria-label="Kembali"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600"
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
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Peserta Terdaftar
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Data seluruh peserta yang sudah melakukan pendaftaran.
              </p>
            </div>
          </div>
        </div>

        {/* Statistik */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Pendaftaran
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              {data.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Peserta Mumi</p>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              {totalMumi}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Peserta Caberawit
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              {totalCaberawit}
            </h2>
          </div>
        </div>

        {/* Daftar Peserta */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:px-6">
            <div>
              <h2 className="font-bold text-slate-900">Daftar Pendaftaran</h2>
              <p className="mt-1 text-xs text-slate-500">
                Menampilkan {filteredData.length} dari {data.length} data
              </p>
            </div>

            {/* Search dan Filter */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Cari peserta..."
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />

              <select
                value={filterSumber}
                onChange={(e) => setFilterSumber(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-amber-500"
              >
                <option value="Semua">Semua Sumber</option>
                <option value="Mumi">Mumi</option>
                <option value="Caberawit">Caberawit</option>
              </select>

              <select
                value={filterDesa}
                onChange={(e) => setFilterDesa(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-amber-500"
              >
                <option value="Semua">Semua Desa</option>
                {listDesa.map((desa) => (
                  <option key={desa} value={desa}>
                    {desa}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabel */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-bold">No.</th>
                  <th className="px-5 py-4 font-bold">Nama Peserta</th>
                  <th className="px-5 py-4 font-bold">Sumber</th>
                  <th className="px-5 py-4 font-bold">Lomba</th>
                  <th className="px-5 py-4 font-bold">Nama Ofisial</th>
                  <th className="px-5 py-4 font-bold">Kategori</th>
                  <th className="px-5 py-4 font-bold">Desa</th>
                  <th className="px-5 py-4 font-bold">Waktu Daftar</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 font-bold">Catatan</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-5 py-16 text-center text-slate-400"
                    >
                      Memuat data peserta...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-16 text-center">
                      <p className="font-semibold text-slate-700">
                        Tidak ada data peserta
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Coba ubah kata kunci atau filter pencarian.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item, index) => (
                    <tr
                      key={item.id || index}
                      className="transition hover:bg-amber-50/40"
                    >
                      <td className="px-5 py-4 text-slate-400">{index + 1}</td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {item.nama || "-"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.sumber === "Mumi"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-purple-50 text-purple-700"
                          }`}
                        >
                          {item.sumber || "-"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.lomba || "-"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.namaOfisial || "-"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.kategori || "-"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.desa || "-"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatTanggal(item.waktu)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === "Terdaftar"
                              ? "bg-green-50 text-green-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.status || "-"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {item.catatan || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
            <p className="text-xs text-slate-500">
              Total {filteredData.length} data ditampilkan
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Sistem Pendaftaran Peserta
        </p>
      </div>
    </main>
  );
}
