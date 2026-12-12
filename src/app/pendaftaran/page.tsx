"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Loader2,
  RotateCcw,
  Send,
  Users,
  X,
  Search,
} from "lucide-react";
import { listDesa } from "@/lib/desa";
import { usePersistentForm } from "@/hooks/usePersistentForm";

/* =========================
    TYPES
  ========================= */

type Peserta = {
  id: string;
  nama: string;
  sumber: string;
  foto: string | null;
};

type SelectedPeserta = Peserta | null;

type Branch = {
  id: string;
  name: string;
  quota: number;
  type?: "normal" | "max" | "rank" | "video";
};

type Category = {
  id: string;
  title: string;
  branches: Branch[];
};

type FormData = {
  desa: string;
  official: string;
  phone: string;
};

type ParticipantData = Record<string, SelectedPeserta[]>;

/* =========================
    KATEGORI LOMBA
  ========================= */

const categories: Category[] = [
  {
    id: "paud",
    title: "Caberawit Kategori PAUD – Kelas 1",
    branches: [
      { id: "paud-doa", name: "Hafalan Doa", quota: 1 },
      { id: "paud-warna", name: "Mewarnai (PAUD)", quota: 10, type: "max" },
    ],
  },
  {
    id: "sd23",
    title: "Kategori SD Kelas 2–3",
    branches: [
      { id: "sd23-surat", name: "Hafalan Surat", quota: 1 },
      { id: "sd23-doa", name: "Hafalan Doa", quota: 1 },
      { id: "sd23-sholat", name: "Ketertiban Sholat", quota: 5 },
    ],
  },
  {
    id: "sd45",
    title: "Kategori SD Kelas 4–5",
    branches: [
      { id: "sd45-pegon", name: "Baca Tulis Pegon", quota: 1 },
      { id: "sd45-surat", name: "Hafalan Surat Pendek", quota: 1 },
      { id: "sd45-doa", name: "Hafalan Doa", quota: 1 },
    ],
  },
  {
    id: "sd6-smp2",
    title: "Kategori SD Kelas 6 – Kelas 2 SMP",
    branches: [
      { id: "sd6-qiroah", name: "Qiroatul Qur’an", quota: 1 },
      { id: "sd6-pegon", name: "Baca Tulis Pegon", quota: 1 },
      { id: "sd6-adzan", name: "Adzan", quota: 1 },
      { id: "sd6-surat", name: "Hafalan Surat", quota: 1 },
      { id: "sd6-dalil", name: "Hafalan Dalil", quota: 1 },
      { id: "sd6-doa", name: "Hafalan Doa", quota: 1 },
    ],
  },
  {
    id: "smp3-sma2",
    title: "Kategori Kelas 3 SMP – 2 SMA",
    branches: [
      { id: "smp3-qiroah", name: "Qiroatul Qur’an", quota: 1 },
      { id: "smp3-surat", name: "Hafalan Surat", quota: 1 },
      { id: "smp3-tafsir", name: "Tafsir Qur’an", quota: 1 },
      { id: "smp3-adzan", name: "Adzan", quota: 1 },
      { id: "smp3-r1", name: "Rengking 1", quota: 6, type: "rank" },
    ],
  },
  {
    id: "sma3-pranikah",
    title: "Kategori Kelas 3 SMA – Pra Nikah",
    branches: [{ id: "sma3-r1", name: "Rengking 1", quota: 6, type: "rank" }],
  },
  {
    id: "umum",
    title: "Kategori Umum",
    branches: [
      { id: "video-moment", name: "Video Moment", quota: 1, type: "video" },
    ],
  },
];

/* =========================
    INITIAL PARTICIPANTS
  ========================= */

const initialParticipants: ParticipantData = Object.fromEntries(
  categories.flatMap((category) =>
    category.branches.flatMap((branch) => {
      if (branch.type === "rank") {
        return [
          [`${branch.id}-putra`, [null]],
          [`${branch.id}-putri`, [null]],
        ];
      }

      return [
        [branch.id, Array(branch.type === "max" ? 1 : branch.quota).fill(null)],
      ];
    }),
  ),
);

type RegistrationDraft = {
  form: FormData;
  participants: ParticipantData;
  videoMembers: SelectedPeserta[];
  declaration: boolean;
};

const initialDraft: RegistrationDraft = {
  form: {
    desa: "",
    official: "",
    phone: "",
  },
  participants: initialParticipants,
  videoMembers: [],
  declaration: false,
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-600/10";

/* =========================
    SEARCH PARTICIPANT
  ========================= */

function SearchPeserta({
  value,
  onSelect,
  onRemove,
  placeholder = "Cari nama peserta...",
}: {
  value: SelectedPeserta;
  onSelect: (peserta: SelectedPeserta) => void;
  onRemove?: () => void;
  placeholder?: string;
}) {
  const [keyword, setKeyword] = useState("");
  const [hasil, setHasil] = useState<Peserta[]>([]);
  const [mencari, setMencari] = useState(false);
  const [errorCari, setErrorCari] = useState("");

  const requestId = useRef(0);

  async function cariNama(value: string) {
    setKeyword(value);
    setHasil([]);
    setErrorCari("");

    const currentRequest = ++requestId.current;

    if (value.trim().length < 2) {
      setMencari(false);
      return;
    }

    setMencari(true);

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
      setErrorCari("Gagal mencari peserta. Silakan coba lagi.");
    } finally {
      if (currentRequest === requestId.current) {
        setMencari(false);
      }
    }
  }

  function pilihPeserta(item: Peserta) {
    requestId.current++;
    setKeyword("");
    setHasil([]);
    setErrorCari("");
    setMencari(false);
    onSelect(item);
  }

  function gantiPeserta() {
    requestId.current++;
    setKeyword("");
    setHasil([]);
    setErrorCari("");
    setMencari(false);
    onSelect(null);
  }

  const tampilkanDropdown = !value && keyword.trim().length >= 2;

  return (
    <div className="relative">
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
          {value.foto ? (
            <Image
              src={value.foto}
              alt={value.nama}
              width={48}
              height={48}
              unoptimized
              className="h-12 w-12 shrink-0 rounded-full border border-green-200 object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">
              {value.nama.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-green-700">
              Peserta dipilih
            </p>
            <p className="truncate text-sm font-bold text-green-900">
              {value.nama}
            </p>
            <p className="text-[10px] text-green-700">Sumber: {value.sumber}</p>
          </div>

          <button
            type="button"
            onClick={gantiPeserta}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-green-700 hover:bg-green-100"
            title="Ganti peserta"
          >
            <Search size={16} />
          </button>

          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
              title="Hapus slot"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={keyword}
                onChange={(e) => cariNama(e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                className={`${inputClass} pl-9`}
              />
            </div>

            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-500 transition hover:bg-red-100"
                title="Hapus kolom"
                aria-label="Hapus kolom"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {tampilkanDropdown && (
            <div className="absolute left-0 right-0 top-full z-100 mt-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              {mencari ? (
                <div className="flex items-center justify-center gap-3 px-4 py-5 text-sm text-slate-500">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-green-500/30 border-t-green-600" />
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
                    Coba periksa nama yang dimasukkan.
                  </p>
                </div>
              ) : (
                hasil.map((item, index) => (
                  <button
                    type="button"
                    key={item.id || `${item.sumber}-${item.nama}-${index}`}
                    onClick={() => pilihPeserta(item)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-green-50"
                  >
                    {item.foto ? (
                      <Image
                        src={item.foto}
                        alt={item.nama}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
                        {item.nama.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {item.nama}
                      </p>
                      <p className="text-xs text-slate-500">{item.sumber}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </>
      )}

      {!value && (
        <p className="mt-1 text-[10px] text-slate-400">
          Ketik minimal 2 karakter nama peserta.
        </p>
      )}
    </div>
  );
}

/* =========================
    MAIN PAGE
  ========================= */

export default function PendaftaranPage() {
  const { data, updateField, step, next, back, hydrated, clearDraft } =
    usePersistentForm<RegistrationDraft>({
      key: "fas-2026-pendaftaran",
      initialData: initialDraft,
      initialStep: 1,
      minStep: 1,
      maxStep: 3,
      ttlMs: 24 * 60 * 60 * 1000,
      debounceMs: 300,
      storage: "local",
    });

  const { form, participants, videoMembers, declaration } = data;

  const [openCategory, setOpenCategory] = useState("paud");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [submittedDesa, setSubmittedDesa] = useState("");

  /* =========================
      UPDATE PARTICIPANTS
    ========================= */

  function updateFormField<K extends keyof FormData>(
    field: K,
    value: FormData[K],
  ) {
    updateField("form", (prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function updateParticipant(
    branchId: string,
    index: number,
    value: SelectedPeserta,
  ) {
    updateField("participants", (prev) => ({
      ...prev,
      [branchId]: (prev[branchId] || []).map((item, i) =>
        i === index ? value : item,
      ),
    }));
  }

  function addParticipant(branchId: string, max = 10) {
    updateField("participants", (prev) => {
      if ((prev[branchId] || []).length >= max) return prev;

      return {
        ...prev,
        [branchId]: [...(prev[branchId] || []), null],
      };
    });
  }

  function removeParticipant(branchId: string, index: number) {
    updateField("participants", (prev) => ({
      ...prev,
      [branchId]: (prev[branchId] || []).filter((_, i) => i !== index),
    }));
  }

  function addVideoMember() {
    updateField("videoMembers", (prev) => [...prev, null]);
  }

  function updateVideoMember(index: number, value: SelectedPeserta) {
    updateField("videoMembers", (prev) =>
      prev.map((item, i) => (i === index ? value : item)),
    );
  }

  function removeVideoMember(index: number) {
    updateField("videoMembers", (prev) => prev.filter((_, i) => i !== index));
  }

  function handleResetDraft() {
    if (
      !window.confirm(
        "Hapus semua draft dan mulai ulang pendaftaran dari awal?",
      )
    ) {
      return;
    }

    clearDraft();
    setOpenCategory("paud");
    setMessage("");
    setSuccess(false);
    setSubmittedDesa("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function totalFilled() {
    const branchTotal = Object.values(participants)
      .flat()
      .filter((item) => item !== null).length;

    return branchTotal + videoMembers.filter((item) => item !== null).length;
  }

  /* =========================
      VALIDATION
    ========================= */

  function validateStep1() {
    if (!form.desa) {
      setMessage("Silakan pilih desa terlebih dahulu.");
      return false;
    }

    if (!form.official.trim()) {
      setMessage("Nama Official / PJ Desa wajib diisi.");
      return false;
    }

    setMessage("");
    return true;
  }

  function validateStep2() {
    // Draft lama mungkin masih menyimpan peserta tanpa ID Generus.
    // Peserta seperti ini harus dipilih ulang dari hasil pencarian.
    const semuaPeserta = [
      ...Object.values(participants).flat(),
      ...videoMembers,
    ];

    const adaPesertaTanpaId = semuaPeserta.some(
      (item) =>
        item !== null &&
        (item.id === undefined ||
          item.id === null ||
          (typeof item.id !== "string" && typeof item.id !== "number") ||
          !String(item.id).trim()),
    );

    if (adaPesertaTanpaId) {
      setMessage(
        "Draft peserta masih menggunakan data lama. Silakan pilih ulang peserta yang sudah tersimpan agar ID Generus terbaca.",
      );
      return false;
    }

    for (const category of categories) {
      for (const branch of category.branches) {
        const selected = participants[branch.id] || [];

        // Video moment: ketua wajib, anggota opsional
        if (branch.type === "video") {
          if (!selected[0]) {
            setOpenCategory(category.id);
            setMessage("Pilih ketua atau perwakilan Video Moment.");
            return false;
          }
          continue;
        }

        // Mewarnai: minimal 1 peserta, slot tambahan opsional
        if (branch.type === "max") {
          const filled = selected.filter(Boolean);

          if (filled.length === 0) {
            setOpenCategory(category.id);
            setMessage(`Pilih minimal 1 peserta pada cabang ${branch.name}.`);
            return false;
          }
          continue;
        }

        // Rengking 1: minimal 1 putra & 1 putri, slot tambahan opsional (maks 3)
        if (branch.type === "rank") {
          const putraFilled = (participants[`${branch.id}-putra`] || []).filter(
            Boolean,
          );
          const putriFilled = (participants[`${branch.id}-putri`] || []).filter(
            Boolean,
          );

          if (putraFilled.length === 0) {
            setOpenCategory(category.id);
            setMessage(
              `Pilih minimal 1 peserta Putra pada cabang ${branch.name}.`,
            );
            return false;
          }

          if (putriFilled.length === 0) {
            setOpenCategory(category.id);
            setMessage(
              `Pilih minimal 1 peserta Putri pada cabang ${branch.name}.`,
            );
            return false;
          }
          continue;
        }

        // Cabang normal: semua slot wajib
        const missing = selected.some((item) => item === null);

        if (missing) {
          setOpenCategory(category.id);
          setMessage(`Lengkapi peserta pada cabang ${branch.name}.`);
          return false;
        }
      }
    }

    setMessage("");
    return true;
  }

  /* =========================
      NAVIGATION
    ========================= */

  function nextStep() {
    setMessage("");

    if (step === 1) {
      if (!validateStep1()) return;

      next();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (step === 2) {
      if (!validateStep2()) return;

      next();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function prevStep() {
    setMessage("");
    back();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* =========================
      SUBMIT
    ========================= */

  async function submitRegistration() {
    if (!declaration) {
      setMessage("Centang pernyataan sebelum mengirim pendaftaran.");
      return;
    }

    setLoading(true);
    setMessage("");

    const dataPeserta = categories.flatMap((category) =>
      category.branches.flatMap((branch) => {
        const selected = participants[branch.id] || [];

        if (branch.type === "video") {
          const ketua = selected[0];

          if (!ketua) return [];

          return [
            {
              id: String(ketua.id).trim(),
              lomba: branch.name,
              kategori: category.title,
              anggota: videoMembers
                .filter((item): item is Peserta => item !== null)
                .map((item) => ({
                  id: String(item.id).trim(),
                })),
            },
          ];
        }

        if (branch.type === "rank") {
          const putra = participants[`${branch.id}-putra`] || [];
          const putri = participants[`${branch.id}-putri`] || [];

          return [...putra, ...putri]
            .filter((item): item is Peserta => item !== null)
            .map((item) => ({
              id: String(item.id).trim(),
              lomba: branch.name,
              kategori: category.title,
            }));
        }

        return selected
          .filter((item): item is Peserta => item !== null)
          .map((item) => ({
            id: String(item.id).trim(),
            lomba: branch.name,
            kategori: category.title,
          }));
      }),
    );

    try {
      const response = await fetch("/api/pendaftaran-kolektif", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          desa: form.desa,
          namaOfisial: form.official.trim(),
          whatsapp: form.phone.trim(),
          peserta: dataPeserta,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Pendaftaran gagal dikirim.");
      }

      setSubmittedDesa(form.desa);
      setSuccess(true);
      setMessage(result.message || "Pendaftaran kolektif berhasil dikirim!");
      clearDraft();
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengirim pendaftaran.",
      );
    } finally {
      setLoading(false);
    }
  }

  /* =========================
      RENDER BRANCH
    ========================= */

  function renderBranch(branch: Branch, category: Category) {
    const names = participants[branch.id] || [];

    return (
      <div
        key={branch.id}
        className="relative border-b border-slate-100 py-4 last:border-b-0"
      >
        <div className="font-bold text-sm text-green-800">{branch.name}</div>

        <p className="mb-3 mt-1 text-xs text-slate-500">
          {branch.type === "max"
            ? "Maksimal 10 orang per desa"
            : branch.type === "rank"
              ? "Maksimal 3 putra + 3 putri per desa"
              : branch.type === "video"
                ? "1 tim per desa"
                : `Kuota ${branch.quota} orang per desa`}
        </p>

        {/* MEWARNAI */}
        {branch.type === "max" && (
          <>
            <div className="space-y-2">
              {names.map((peserta, index) => (
                <SearchPeserta
                  key={`${branch.id}-${index}`}
                  value={peserta}
                  onSelect={(item) => updateParticipant(branch.id, index, item)}
                  onRemove={
                    names.length > 1
                      ? () => removeParticipant(branch.id, index)
                      : undefined
                  }
                  placeholder={`Cari peserta ${index + 1}`}
                />
              ))}
            </div>

            {names.length < 10 && (
              <button
                type="button"
                onClick={() => addParticipant(branch.id)}
                className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800 hover:bg-green-100"
              >
                + Tambah peserta ({names.length}/10)
              </button>
            )}
          </>
        )}

        {/* RENGKING 1 */}
        {branch.type === "rank" &&
          (() => {
            const putraKey = `${branch.id}-putra`;
            const putriKey = `${branch.id}-putri`;
            const putraNames = participants[putraKey] || [null];
            const putriNames = participants[putriKey] || [null];

            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* PUTRA */}
                <div className="rounded-xl bg-blue-50 p-3">
                  <p className="mb-2 text-xs font-bold text-blue-800">
                    Putra (Maksimal 3 orang)
                  </p>

                  <div className="space-y-2">
                    {putraNames.map((peserta, index) => (
                      <SearchPeserta
                        key={`${putraKey}-${index}`}
                        value={peserta}
                        onSelect={(item) =>
                          updateParticipant(putraKey, index, item)
                        }
                        onRemove={
                          putraNames.length > 1
                            ? () => removeParticipant(putraKey, index)
                            : undefined
                        }
                        placeholder={`Cari Putra ${index + 1}`}
                      />
                    ))}
                  </div>

                  {putraNames.length < 3 && (
                    <button
                      type="button"
                      onClick={() => addParticipant(putraKey, 3)}
                      className="mt-3 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
                    >
                      + Tambah putra ({putraNames.length}/3)
                    </button>
                  )}
                </div>

                {/* PUTRI */}
                <div className="rounded-xl bg-pink-50 p-3">
                  <p className="mb-2 text-xs font-bold text-pink-800">
                    Putri (Maksimal 3 orang)
                  </p>

                  <div className="space-y-2">
                    {putriNames.map((peserta, index) => (
                      <SearchPeserta
                        key={`${putriKey}-${index}`}
                        value={peserta}
                        onSelect={(item) =>
                          updateParticipant(putriKey, index, item)
                        }
                        onRemove={
                          putriNames.length > 1
                            ? () => removeParticipant(putriKey, index)
                            : undefined
                        }
                        placeholder={`Cari Putri ${index + 1}`}
                      />
                    ))}
                  </div>

                  {putriNames.length < 3 && (
                    <button
                      type="button"
                      onClick={() => addParticipant(putriKey, 3)}
                      className="mt-3 rounded-lg border border-pink-200 bg-white px-3 py-2 text-xs font-bold text-pink-800 hover:bg-pink-100"
                    >
                      + Tambah putri ({putriNames.length}/3)
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

        {/* VIDEO MOMENT */}
        {branch.type === "video" && (
          <>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Ketua / Perwakilan Tim
            </label>

            <SearchPeserta
              value={names[0] || null}
              onSelect={(item) => updateParticipant(branch.id, 0, item)}
              placeholder="Cari ketua tim..."
            />

            <label className="mb-2 mt-4 block text-xs font-semibold text-slate-600">
              Anggota Tim Lainnya (opsional)
            </label>

            <div className="space-y-2">
              {videoMembers.map((member, index) => (
                <SearchPeserta
                  key={index}
                  value={member}
                  onSelect={(item) => updateVideoMember(index, item)}
                  onRemove={() => removeVideoMember(index)}
                  placeholder={`Cari anggota ${index + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={addVideoMember}
              className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800 hover:bg-green-100"
            >
              + Tambah anggota tim
            </button>
          </>
        )}

        {/* CABANG NORMAL */}
        {(!branch.type || branch.type === "normal") && (
          <div className="space-y-2">
            {Array.from({ length: branch.quota }, (_, index) => (
              <SearchPeserta
                key={index}
                value={names[index] || null}
                onSelect={(item) => updateParticipant(branch.id, index, item)}
                placeholder={
                  branch.quota > 1
                    ? `Cari peserta ${index + 1}`
                    : "Cari nama peserta"
                }
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  /* =========================
      MAIN UI
    ========================= */

  return (
    <main className="min-h-screen bg-[#f4f8f5] pb-32">
      <div className="mx-auto max-w-xl overflow-hidden bg-white shadow-sm sm:my-5 sm:rounded-2xl">
        {/* HERO */}
        <header className="relative overflow-hidden border-b-8 border-yellow-400 bg-linear-to-br from-green-50 via-white to-sky-50 px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] border-yellow-400 bg-white text-2xl">
              🌙
            </div>

            <div>
              <p className="text-xs font-extrabold text-green-800">
                PPG DAERAH BANDARLAMPUNG
              </p>

              <h1 className="mt-1 text-xl font-black leading-tight text-green-900 sm:text-2xl">
                FESTIVAL ANAK SHOLIH
                <br />
                (FAS) 2026
              </h1>
            </div>
          </div>

          <p className="mt-3 text-xs font-bold text-green-700">
            Generasi Islami, Berakhlak Mulia, Berprestasi
          </p>

          <div className="pointer-events-none absolute bottom-3 right-3 text-3xl">
            👦🏻 📗 👧🏻
          </div>
        </header>

        {/* TITLE */}
        <div className="flex items-center gap-3 bg-green-700 px-5 py-4 text-white">
          <ClipboardList size={28} />

          <div>
            <h2 className="text-lg font-extrabold">
              Formulir Pendaftaran Peserta
            </h2>
            <p className="text-xs text-green-100">
              PPG Daerah Bandarlampung Tahun 2026
            </p>
          </div>
        </div>

        {/* STEPPER */}
        <div className="relative flex justify-between px-5 py-5">
          <div className="absolute left-[22%] right-[22%] top-9.25 h-0.75 bg-slate-200" />

          {["Identitas Desa", "Data Peserta", "Konfirmasi"].map(
            (label, index) => {
              const number = index + 1;
              const active = !success && step === number;
              const done = success || step > number;

              return (
                <div
                  key={label}
                  className={`relative z-10 w-1/3 text-center text-[11px] font-semibold ${
                    active || done ? "text-green-700" : "text-slate-400"
                  }`}
                >
                  <div
                    className={`mx-auto mb-1 grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white ${
                      active || done ? "bg-green-700" : "bg-slate-300"
                    }`}
                  >
                    {done ? <Check size={17} /> : number}
                  </div>
                  {label}
                </div>
              );
            },
          )}
        </div>

        <div className="space-y-4 px-3 pb-5">
          {!hydrated ? (
            <section className="overflow-hidden rounded-2xl border border-green-100 p-4 shadow-sm">
              <div className="space-y-3 animate-pulse">
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="h-10 w-full rounded-xl bg-slate-100" />
                <div className="h-10 w-full rounded-xl bg-slate-100" />
                <div className="h-10 w-full rounded-xl bg-slate-100" />
              </div>
            </section>
          ) : (
            <>
              {!success && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <RotateCcw size={13} />
                    Hapus draft / Mulai ulang
                  </button>
                </div>
              )}

              {success ? (
                <section className="overflow-hidden rounded-2xl border border-green-100 shadow-sm">
                  <div className="bg-green-700 px-4 py-3 font-extrabold text-white">
                    3. Pernyataan Pendaftaran
                  </div>
                  <div className="p-4">
                    <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
                      <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-700">
                        <Check size={28} />
                      </div>

                      <h3 className="text-lg font-extrabold text-green-900">
                        Pendaftaran Berhasil!
                      </h3>

                      <p className="mt-2 text-sm text-green-700">
                        Data pendaftaran desa {submittedDesa} sudah berhasil
                        dikirim.
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setSuccess(false);
                          setMessage("");
                          setSubmittedDesa("");
                          setOpenCategory("paud");
                        }}
                        className="mt-4 inline-flex items-center justify-center rounded-xl bg-green-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-green-800"
                      >
                        Buat Pendaftaran Baru
                      </button>
                    </div>
                  </div>
                </section>
              ) : (
                <>
                  {/* STEP 1 */}
                  {step === 1 && (
                    <section className="overflow-hidden rounded-2xl border border-green-100 shadow-sm">
                      <div className="bg-green-700 px-4 py-3 font-extrabold text-white">
                        1. Identitas Desa
                      </div>

                      <div className="space-y-4 p-4">
                        <p className="text-xs text-slate-500">
                          Lengkapi identitas desa dan penanggung jawab
                          pendaftaran.
                        </p>

                        <div>
                          <label className="mb-2 block text-sm font-bold text-slate-700">
                            Nama Desa <span className="text-red-500">*</span>
                          </label>

                          <select
                            value={form.desa}
                            onChange={(e) =>
                              updateFormField("desa", e.target.value)
                            }
                            className={inputClass}
                          >
                            <option value="">Pilih Nama Desa</option>
                            {listDesa.map((desa) => (
                              <option key={desa} value={desa}>
                                {desa}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-bold text-slate-700">
                            Nama Official / PJ Desa{" "}
                            <span className="text-red-500">*</span>
                          </label>

                          <input
                            value={form.official}
                            onChange={(e) =>
                              updateFormField("official", e.target.value)
                            }
                            placeholder="Masukkan nama official atau PJ desa"
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-bold text-slate-700">
                            Nomor WhatsApp Official
                          </label>

                          <input
                            type="tel"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={form.phone}
                            onChange={(e) =>
                              updateFormField(
                                "phone",
                                e.target.value.replace(/\D/g, ""),
                              )
                            }
                            placeholder="Contoh: 08xxxxxxxxxx"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </section>
                  )}

                  {/* STEP 2 */}
                  {step === 2 && (
                    <section className="overflow-hidden rounded-2xl border border-green-100 shadow-sm">
                      <div className="bg-green-700 px-4 py-3 font-extrabold text-white">
                        2. Pendaftaran Cabang Festival
                      </div>

                      <div className="p-4">
                        <p className="mb-3 text-xs leading-5 text-slate-500">
                          Cari nama peserta melalui pencarian, lalu pilih nama
                          yang sesuai. Setiap kolom mewakili satu orang peserta.
                        </p>

                        <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-xs leading-5 text-green-800">
                          Kuota pada formulir ini adalah jumlah utusan dari
                          setiap desa. Total peserta pada tabel panitia
                          merupakan akumulasi seluruh desa.
                        </div>

                        {categories.map((category) => {
                          const isOpen = openCategory === category.id;

                          const filled = category.branches.reduce(
                            (total, branch) => {
                              if (branch.type === "rank") {
                                const putraCount = (
                                  participants[`${branch.id}-putra`] || []
                                ).filter(Boolean).length;
                                const putriCount = (
                                  participants[`${branch.id}-putri`] || []
                                ).filter(Boolean).length;
                                return total + putraCount + putriCount;
                              }

                              return (
                                total +
                                (participants[branch.id] || []).filter(Boolean)
                                  .length
                              );
                            },
                            0,
                          );

                          const categoryFilled =
                            filled +
                            (category.id === "umum"
                              ? videoMembers.filter(Boolean).length
                              : 0);

                          return (
                            <div
                              key={category.id}
                              className={`relative mb-3 rounded-xl border border-green-200 ${
                                isOpen ? "z-20" : "z-0"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenCategory(isOpen ? "" : category.id)
                                }
                                className="flex w-full items-center justify-between gap-2 bg-green-50 px-3 py-3 text-left"
                              >
                                <span className="text-sm font-extrabold text-green-900">
                                  {category.title}
                                </span>

                                <span className="flex shrink-0 items-center gap-2">
                                  <span className="rounded-full bg-green-700 px-2 py-1 text-[10px] font-bold text-white">
                                    {categoryFilled} Terisi
                                  </span>

                                  {isOpen ? (
                                    <ChevronUp
                                      size={18}
                                      className="text-green-800"
                                    />
                                  ) : (
                                    <ChevronDown
                                      size={18}
                                      className="text-green-800"
                                    />
                                  )}
                                </span>
                              </button>

                              {isOpen && (
                                <div className="relative bg-white px-3 py-1">
                                  {category.branches.map((branch) =>
                                    renderBranch(branch, category),
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* STEP 3 */}
                  {step === 3 && (
                    <section className="overflow-hidden rounded-2xl border border-green-100 shadow-sm">
                      <div className="bg-green-700 px-4 py-3 font-extrabold text-white">
                        3. Pernyataan Pendaftaran
                      </div>

                      <div className="space-y-4 p-4">
                        {success ? (
                          <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
                            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-700">
                              <Check size={28} />
                            </div>

                            <h3 className="text-lg font-extrabold text-green-900">
                              Pendaftaran Berhasil!
                            </h3>

                            <p className="mt-2 text-sm text-green-700">
                              Data pendaftaran desa {form.desa} sudah berhasil
                              dikirim.
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* DECLARATION */}
                            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                              <h3 className="mb-2 font-extrabold text-blue-900">
                                Konfirmasi Data
                              </h3>

                              <p className="text-xs leading-5 text-blue-900">
                                Saya menyatakan bahwa data peserta yang
                                didaftarkan sudah benar dan sesuai dengan
                                ketentuan lomba FAS 2026.
                              </p>

                              <label className="mt-4 flex cursor-pointer items-start gap-2 text-xs font-semibold text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={declaration}
                                  onChange={(e) =>
                                    updateField("declaration", e.target.checked)
                                  }
                                  className="mt-0.5 accent-green-700"
                                />
                                Data peserta sudah diperiksa oleh Official/PJ
                                Desa.
                              </label>
                            </div>

                            {/* IDENTITY SUMMARY */}
                            <div className="rounded-xl border border-slate-200 p-4">
                              <h3 className="mb-3 font-bold text-slate-800">
                                Ringkasan Identitas
                              </h3>

                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between gap-3">
                                  <span className="text-slate-500">Desa</span>
                                  <span className="text-right font-semibold text-slate-800">
                                    {form.desa}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-slate-500">
                                    Official / PJ
                                  </span>
                                  <span className="text-right font-semibold text-slate-800">
                                    {form.official}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-slate-500">
                                    WhatsApp
                                  </span>
                                  <span className="text-right font-semibold text-slate-800">
                                    {form.phone || "-"}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3 border-t border-slate-100 pt-2">
                                  <span className="text-slate-500">
                                    Jumlah peserta
                                  </span>
                                  <span className="font-bold text-green-700">
                                    {totalFilled()} orang
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* PARTICIPANT SUMMARY */}
                            <div className="rounded-xl border border-slate-200 p-4">
                              <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-800">
                                <Users size={17} />
                                Daftar Peserta
                              </h3>

                              <div className="space-y-4">
                                {categories.map((category) => {
                                  const rows = category.branches.flatMap(
                                    (branch) => {
                                      if (branch.type === "rank") {
                                        const putra = (
                                          participants[`${branch.id}-putra`] ||
                                          []
                                        ).filter(
                                          (item): item is Peserta =>
                                            item !== null,
                                        );
                                        const putri = (
                                          participants[`${branch.id}-putri`] ||
                                          []
                                        ).filter(
                                          (item): item is Peserta =>
                                            item !== null,
                                        );

                                        return [
                                          ...putra.map((item) => ({
                                            lomba: `${branch.name} (Putra)`,
                                            nama: item.nama,
                                            sumber: item.sumber,
                                          })),
                                          ...putri.map((item) => ({
                                            lomba: `${branch.name} (Putri)`,
                                            nama: item.nama,
                                            sumber: item.sumber,
                                          })),
                                        ];
                                      }

                                      const selected = (
                                        participants[branch.id] || []
                                      ).filter(
                                        (item): item is Peserta =>
                                          item !== null,
                                      );

                                      return selected.map((item) => ({
                                        lomba: branch.name,
                                        nama: item.nama,
                                        sumber: item.sumber,
                                      }));
                                    },
                                  );

                                  if (category.id === "umum") {
                                    videoMembers
                                      .filter(
                                        (item): item is Peserta =>
                                          item !== null,
                                      )
                                      .forEach((item) => {
                                        rows.push({
                                          lomba: "Video Moment (Anggota)",
                                          nama: item.nama,
                                          sumber: item.sumber,
                                        });
                                      });
                                  }

                                  if (!rows.length) return null;

                                  return (
                                    <div key={category.id}>
                                      <p className="mb-2 text-xs font-extrabold text-green-800">
                                        {category.title}
                                      </p>

                                      <div className="space-y-1.5">
                                        {rows.map((row, index) => (
                                          <div
                                            key={`${row.lomba}-${index}`}
                                            className="rounded-lg bg-slate-50 p-2.5 text-xs"
                                          >
                                            <div className="flex items-start justify-between gap-3">
                                              <span className="text-slate-500">
                                                {row.lomba}
                                              </span>

                                              <span className="text-right font-semibold text-slate-800">
                                                {row.nama}
                                              </span>
                                            </div>

                                            <p className="mt-1 text-right text-[10px] text-slate-400">
                                              {row.sumber}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </section>
                  )}
                </>
              )}
            </>
          )}

          {/* MESSAGE */}
          {message && (
            <div
              className={`rounded-xl border p-3 text-sm font-semibold ${
                success
                  ? "border-green-200 bg-green-50 text-green-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {message}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <footer className="border-t-6 border-yellow-400 bg-green-900 px-4 py-5 text-center text-xs font-bold text-white">
          PPG DAERAH BANDARLAMPUNG | FAS 2026
        </footer>
      </div>

      {/* BOTTOM ACTIONS */}
      {hydrated && !success && (
        <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 px-3 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto flex max-w-xl gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                <ArrowLeft size={17} />
                Kembali
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-green-800"
              >
                Selanjutnya
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                onClick={submitRegistration}
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Mengirim Pendaftaran...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Kirim Pendaftaran
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
  