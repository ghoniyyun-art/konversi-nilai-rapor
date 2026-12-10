import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { PengaturanPersentaseData } from '../types/rapor';
import { formatAngkaId } from '../utils/perhitungan';

interface PengaturanPersentaseProps {
  nilai: PengaturanPersentaseData;
  onChange: (baru: PengaturanPersentaseData) => void;
}

export const PengaturanPersentase: React.FC<PengaturanPersentaseProps> = ({
  nilai,
  onChange,
}) => {
  const total =
    (Number.isFinite(nilai.lm) ? nilai.lm : 0) +
    (Number.isFinite(nilai.aslm) ? nilai.aslm : 0) +
    (Number.isFinite(nilai.asas) ? nilai.asas : 0);

  const totalTepat = Math.abs(total - 100) < 0.001;

  const handleUbah = (kunci: keyof PengaturanPersentaseData, raw: string) => {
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

  return (
    <section
      aria-labelledby="judul-pengaturan-persentase"
      className="bg-[#FEF9C3] border border-[#FACC15] rounded-xl p-4 sm:p-5 shadow-sm print-yellow"
    >
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <h2
          id="judul-pengaturan-persentase"
          className="text-sm font-bold tracking-wide text-amber-950"
        >
          INPUT PERSENTASE NILAI RAPOR
        </h2>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="input-persen-lm"
            className="text-sm font-medium text-amber-950 leading-snug"
          >
            Sumatif Lingkup Materi (LM)
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              id="input-persen-lm"
              type="number"
              min={0}
              max={100}
              step="any"
              value={nilai.lm}
              onChange={(e) => handleUbah('lm', e.target.value)}
              className="w-20 h-9 px-2.5 text-right text-sm font-semibold tabular-nums bg-white border border-amber-400 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            <span className="text-sm font-semibold text-amber-900 w-4">%</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="input-persen-aslm"
            className="text-sm font-medium text-amber-950 leading-snug"
          >
            Sumatif Lingkup Materi / ASLM / UTS
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              id="input-persen-aslm"
              type="number"
              min={0}
              max={100}
              step="any"
              value={nilai.aslm}
              onChange={(e) => handleUbah('aslm', e.target.value)}
              className="w-20 h-9 px-2.5 text-right text-sm font-semibold tabular-nums bg-white border border-amber-400 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            <span className="text-sm font-semibold text-amber-900 w-4">%</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="input-persen-asas"
            className="text-sm font-medium text-amber-950 leading-snug"
          >
            Sumatif Akhir Semester / ASAS / UAS
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              id="input-persen-asas"
              type="number"
              min={0}
              max={100}
              step="any"
              value={nilai.asas}
              onChange={(e) => handleUbah('asas', e.target.value)}
              className="w-20 h-9 px-2.5 text-right text-sm font-semibold tabular-nums bg-white border border-amber-400 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            <span className="text-sm font-semibold text-amber-900 w-4">%</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-amber-300/80 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-amber-950 tabular-nums">
          Total: {formatAngkaId(total, 1)}%
        </span>

        {totalTepat ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Persentase valid (100%)</span>
          </span>
        ) : (
          <span
            role="alert"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Total persentase harus 100%</span>
          </span>
        )}
      </div>
    </section>
  );
};
