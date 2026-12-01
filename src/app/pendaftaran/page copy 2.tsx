"use client";

import { useState, useRef } from "react";
import { lomba } from "@/lib/lomba";
import { listkategori } from "@/lib/kategori";
import { listDesa } from "@/lib/desa";
import Link from "next/link";

type Peserta = {
  nama: string;
  sumber: string;
};

export default function PendaftaranPage() {
  const [keyword, setKeyword] = useState("");
  const [hasil, setHasil] = useState<Peserta[]>([]);
  const [peserta, setPeserta] = useState<Peserta | null>(null);

  const [namaLomba, setNamaLomba] = useState("");
  const [namaOfisial, setNamaOfisial] = useState("");
  const [kategori, setKategori] = useState("");
  const [desa, setDesa] = useState("");

  const [loading, setLoading] = useState(false);
  const [mencari, setMencari] = useState(false);
  const [errorCari, setErrorCari] = useState("");
  const [pesan, setPesan] = useState("");

  const requestId = useRef(0);

  async function cariNama(value: string) {
    setKeyword(value);
    setPeserta(null);
    setPesan("");
    setErrorCari("");

    const currentRequest = ++requestId.current;

    if (value.trim().length < 2) {
      setHasil([]);
      setMencari(false);
      return;
    }

    setMencari(true);
    setHasil([]);

    try {
      const response = await fetch(
        `/api/cari-peserta?q=${encodeURIComponent(value.trim())}`,
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mencari peserta");
      }

      if (currentRequest !== requestId.current) return;

      setHasil(result.data || []);
    } catch {
      if (currentRequest !== requestId.current) return;

      setHasil([]);
      setErrorCari("Gagal mencari nama peserta. Silakan coba lagi.");
    } finally {
      if (currentRequest === requestId.current) {
        setMencari(false);
      }
    }
  }

  async function daftar(e: React.FormEvent) {
    e.preventDefault();

    if (
      !peserta ||
      !namaLomba ||
      !namaOfisial.trim() ||
      !kategori ||
      !desa.trim()
    ) {
      setPesan("Lengkapi semua data pendaftaran");
      return;
    }

    setLoading(true);
    setPesan("");

    try {
      const response = await fetch("/api/pendaftaran", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nama: peserta.nama,
          sumber: peserta.sumber,
          lomba: namaLomba,
          namaOfisial: namaOfisial.trim(),
          kategori,
          desa: desa.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Pendaftaran gagal");
      }

      setPesan("Pendaftaran berhasil!");

      setKeyword("");
      setPeserta(null);
      setHasil([]);
      setMencari(false);
      setErrorCari("");
      setNamaLomba("");
      setNamaOfisial("");
      setKategori("");
      setDesa("");
      requestId.current++;
    } catch (error) {
      setPesan(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  const tampilkanDropdown = !peserta && keyword.trim().length >= 2;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              aria-label="Kembali"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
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
                Pendaftaran Peserta
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Formulir pendaftaran perlombaan
              </p>
            </div>
          </div>

          <div className="mt-6">
            <p className="max-w-lg text-sm leading-6 text-slate-500">
              Silakan lengkapi formulir di bawah ini untuk mendaftarkan peserta
              dalam perlombaan.
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Card Header */}
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <h2 className="font-bold text-slate-900">Informasi Pendaftaran</h2>
            <p className="mt-1 text-xs text-slate-500">
              Isi seluruh informasi dengan benar.
            </p>
          </div>

          <form onSubmit={daftar} className="space-y-6 p-6 sm:p-8">
            {/* Peserta */}
            <div>
              <label className={labelClass}>
                Nama Peserta <span className="text-red-500">*</span>
              </label>

              <div className="relative">
                <input
                  value={keyword}
                  onChange={(e) => cariNama(e.target.value)}
                  placeholder="Cari nama peserta..."
                  autoComplete="off"
                  className={inputClass}
                />

                {/* Dropdown pencarian */}
                {tampilkanDropdown && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                    {mencari ? (
                      <div className="flex items-center justify-center gap-3 px-4 py-5 text-sm text-slate-500">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-amber-500/30 border-t-amber-500" />
                        Sedang mencari peserta...
                      </div>
                    ) : errorCari ? (
                      <div className="px-4 py-5 text-center text-sm text-red-500">
                        {errorCari}
                      </div>
                    ) : hasil.length === 0 ? (
                      <div className="px-4 py-5 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          Peserta tidak ditemukan
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Coba periksa kembali nama yang kamu masukkan.
                        </p>
                      </div>
                    ) : (
                      hasil.map((item, index) => (
                        <button
                          type="button"
                          key={`${item.sumber}-${item.nama}-${index}`}
                          onClick={() => {
                            requestId.current++;
                            setMencari(false);
                            setPeserta(item);
                            setKeyword(item.nama);
                            setHasil([]);
                            setErrorCari("");
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-left transition hover:bg-amber-50"
                        >
                          <span className="text-sm font-semibold text-slate-800">
                            {item.nama}
                          </span>

                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {item.sumber}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {peserta && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-green-700">
                    ✓
                  </div>
                  <div>
                    <p className="text-xs font-medium text-green-700">
                      Peserta dipilih
                    </p>
                    <p className="text-sm font-bold text-green-900">
                      {peserta.nama}
                    </p>
                    <p className="text-xs text-green-700">
                      Sumber: {peserta.sumber}
                    </p>
                  </div>
                </div>
              )}

              <p className="mt-2 text-xs text-slate-400">
                Ketik minimal 2 karakter untuk mencari peserta.
              </p>
            </div>

            {/* Ofisial */}
            <div>
              <label className={labelClass}>
                Nama official <span className="text-red-500">*</span>
              </label>

              <input
                value={namaOfisial}
                onChange={(e) => setNamaOfisial(e.target.value)}
                placeholder="Masukkan nama ofisial"
                className={inputClass}
              />
            </div>

            {/* Lomba */}
            <div>
              <label className={labelClass}>
                Cabang Festival <span className="text-red-500">*</span>
              </label>

              <select
                value={namaLomba}
                onChange={(e) => setNamaLomba(e.target.value)}
                className={inputClass}
              >
                <option value="">Pilih cabang festival</option>
                {lomba.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Kategori */}
            <div>
              <label className={labelClass}>
                Kategori <span className="text-red-500">*</span>
              </label>

              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className={inputClass}
              >
                <option value="">Pilih kategori</option>
                {listkategori.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Desa */}
            <div>
              <label className={labelClass}>
                Desa <span className="text-red-500">*</span>
              </label>

              <select
                value={desa}
                onChange={(e) => setDesa(e.target.value)}
                className={inputClass}
              >
                <option value="">Pilih desa</option>
                {listDesa.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifikasi */}
            {pesan && (
              <div
                className={`rounded-xl border p-4 text-sm font-medium ${
                  pesan === "Pendaftaran berhasil!"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {pesan}
              </div>
            )}

            {/* Submit */}
            <div className="border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-4 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" />
                    Menyimpan Pendaftaran...
                  </>
                ) : (
                  "Daftarkan Peserta"
                )}
              </button>

              <p className="mt-4 text-center text-xs text-slate-400">
                Pastikan seluruh data sudah benar sebelum mendaftar.
              </p>
            </div>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Sistem Pendaftaran Peserta
        </p>
      </div>
    </main>
  );
}
