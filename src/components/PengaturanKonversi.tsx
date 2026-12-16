import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { MetodeNilaiRapor, PengaturanKonversiData } from '../types/rapor';
import {
  DESKRIPSI_METODE_RAPOR,
  LABEL_METODE_RAPOR,
} from '../utils/perhitungan';

interface PengaturanKonversiProps {
  nilai: PengaturanKonversiData;
  onChange: (baru: PengaturanKonversiData) => void;
}

const PILIHAN_METODE: MetodeNilaiRapor[] = [
  'konversi_penuh',
  'konversi_di_bawah_kkm',
  'tanpa_konversi',
];

export const PengaturanKonversi: React.FC<PengaturanKonversiProps> = ({
  nilai,
  onChange,
}) => {
  const rentangValid = nilai.kkm < nilai.nilaiTertinggi;

  const handleUbahAngka = (
    kunci: 'kkm' | 'nilaiTertinggi',
    raw: string
  ) => {
    const bersih = raw.replace(',', '.');
    if (bersih === '') {
      onChange({ ...nilai, [kunci]: 0 });
      return;
    }
    const angka = Number(bersih);
    if (!Number.isFinite(angka)) return;
    const clamped = Math.min(100, Math.max(0, angka));
    onChange({ ...nilai, [kunci]: clamped });
  };

  const handleUbahMetode = (metodePerhitungan: MetodeNilaiRapor) => {
    onChange({ ...nilai, metodePerhitungan });
  };

  return (
    <section
      aria-labelledby="judul-pengaturan-konversi"
      className="bg-[#FEF9C3] border border-[#FACC15] rounded-xl p-4 sm:p-5 shadow-sm flex flex-col justify-between print-yellow"
    >
      <div>
        <h2
          id="judul-pengaturan-konversi"
          className="text-sm font-bold tracking-wide text-amber-950 mb-3.5"
        >
          INPUT NILAI KONVERSI
        </h2>

        <div className="space-y-3">
          {/* 2 Input: KKM & Nilai Tertinggi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex sm:flex-col sm:items-stretch items-center justify-between gap-1.5">
              <label
                htmlFor="input-kkm"
                className="text-xs sm:text-sm font-medium text-amber-950"
              >
                KKM
              </label>
              <input
                id="input-kkm"
                type="number"
                min={0}
                max={100}
                step="any"
                value={nilai.kkm}
                onChange={(e) => handleUbahAngka('kkm', e.target.value)}
                className={`w-24 sm:w-full h-9 px-2.5 text-right text-sm font-semibold tabular-nums bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 ${
                  rentangValid
                    ? 'border-amber-400 focus:ring-indigo-600 focus:border-indigo-600'
                    : 'border-red-500 focus:ring-red-600'
                }`}
              />
            </div>

            <div className="flex sm:flex-col sm:items-stretch items-center justify-between gap-1.5">
              <label
                htmlFor="input-nilai-tertinggi"
                className="text-xs sm:text-sm font-medium text-amber-950"
              >
                Nilai Tertinggi
              </label>
              <input
                id="input-nilai-tertinggi"
                type="number"
                min={0}
                max={100}
                step="any"
                value={nilai.nilaiTertinggi}
                onChange={(e) => handleUbahAngka('nilaiTertinggi', e.target.value)}
                className={`w-24 sm:w-full h-9 px-2.5 text-right text-sm font-semibold tabular-nums bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 ${
                  rentangValid
                    ? 'border-amber-400 focus:ring-indigo-600 focus:border-indigo-600'
                    : 'border-red-500 focus:ring-red-600'
                }`}
              />
            </div>
          </div>

          {/* Dropdown Metode Nilai Rapor */}
          <div className="pt-0.5 space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3">
              <label
                htmlFor="select-metode-rapor"
                className="text-sm font-medium text-amber-950 shrink-0"
              >
                Metode Nilai Rapor
              </label>
              <select
                id="select-metode-rapor"
                value={nilai.metodePerhitungan}
                onChange={(e) =>
                  handleUbahMetode(e.target.value as MetodeNilaiRapor)
                }
                className="w-full sm:w-64 h-9 px-2.5 text-sm font-semibold bg-white border border-amber-400 rounded-lg text-slate-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              >
                {PILIHAN_METODE.map((m) => (
                  <option key={m} value={m}>
                    {LABEL_METODE_RAPOR[m]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              {DESKRIPSI_METODE_RAPOR[nilai.metodePerhitungan]}
            </p>
          </div>

          {/* Checkbox Anggap Nilai Kosong = 0 */}
          <div className="pt-1 border-t border-amber-300/70">
            <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={nilai.anggapKosongNol}
                onChange={(e) =>
                  onChange({ ...nilai, anggapKosongNol: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
              />
              <div>
                <span className="text-sm font-semibold text-amber-950">
                  Anggap nilai kosong = 0
                </span>
                <p className="text-xs text-amber-900/80">
                  Jika nonaktif, siswa dengan ASLM/ASAS atau seluruh LM kosong berstatus &ldquo;Belum lengkap&rdquo;.
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-amber-300/80 flex flex-wrap items-center justify-between gap-2">
        {rentangValid ? (
          <>
            <p className="text-xs sm:text-sm font-medium text-amber-950">
              Nilai Terendah Kelas -&gt; KKM | Nilai Tertinggi Kelas -&gt; Nilai Tertinggi
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 tabular-nums">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                KKM {nilai.kkm} · Maks {nilai.nilaiTertinggi}
              </span>
            </span>
          </>
        ) : (
          <span
            role="alert"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Nilai Tertinggi harus lebih besar dari KKM</span>
          </span>
        )}
      </div>
    </section>
  );
};
