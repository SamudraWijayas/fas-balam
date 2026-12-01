import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.3em] text-emerald-600">
          Festival Anak Sholeh
        </p>

        <h1 className="text-4xl font-black leading-tight md:text-6xl">
          Ajang Kreativitas
          <br />
          <span className="text-emerald-500">Generasi Islami</span>
        </h1>

        <p className="mt-5 max-w-xl text-slate-600">
          Silakan melakukan pendaftaran peserta dan melihat daftar peserta
          Festival Anak Sholeh.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            className="rounded-xl bg-emerald-500 px-6 py-3 font-bold text-white transition hover:bg-emerald-600"
            href="/pendaftaran"
          >
            Daftar Peserta
          </Link>

          <Link
            className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-bold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50"
            href="/peserta"
          >
            Daftar Peserta Terdaftar
          </Link>
        </div>
      </div>
    </main>
  );
}
