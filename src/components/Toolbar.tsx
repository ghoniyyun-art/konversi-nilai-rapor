import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  FileSpreadsheet,
  FileUp,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';

interface ToolbarProps {
  onTambahSiswa: () => void;
  onAturJumlahSiswa: (jumlahBaru: number) => void;
  onBukaImporExcel: () => void;
  onIsiContoh: () => void;
  onSimpanExcel: () => void;
  onBukaUnduhCetak: () => void;
  onBukaReset: () => void;
  jumlahBaris: number;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  onTambahSiswa,
  onAturJumlahSiswa,
  onBukaImporExcel,
  onIsiContoh,
  onSimpanExcel,
  onBukaUnduhCetak,
  onBukaReset,
  jumlahBaris,
}) => {
  const [inputJumlah, setInputJumlah] = useState<string>(String(jumlahBaris));

  useEffect(() => {
    setInputJumlah(String(jumlahBaris));
  }, [jumlahBaris]);

  const terapkanJumlah = () => {
    const parsed = parseInt(inputJumlah.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setInputJumlah(String(jumlahBaris));
      return;
    }
    if (parsed !== jumlahBaris) {
      onAturJumlahSiswa(parsed);
    }
  };

  return (
    <div className="no-print bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pengaturan Jumlah Siswa Tanpa Batas Maksimal */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 min-h-[44px] sm:min-h-[40px]">
            <Users className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
            <label
              htmlFor="input-jumlah-siswa"
              className="text-xs sm:text-sm font-medium text-slate-700 whitespace-nowrap"
            >
              Jumlah Siswa:
            </label>
            <input
              id="input-jumlah-siswa"
              type="number"
              min={1}
              step={1}
              value={inputJumlah}
              onChange={(e) => setInputJumlah(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  terapkanJumlah();
                }
              }}
              aria-label="Atur jumlah baris siswa tanpa batas maksimal"
              className="w-20 h-8 px-2 text-center text-sm font-semibold tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
            />
            <button
              type="button"
              onClick={terapkanJumlah}
              className="h-8 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Terapkan
            </button>
          </div>

          <button
            type="button"
            onClick={onTambahSiswa}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 active:bg-indigo-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tambah Siswa</span>
          </button>

          <button
            type="button"
            onClick={onBukaImporExcel}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tambah Siswa dengan Excel</span>
          </button>

          <button
            type="button"
            onClick={onIsiContoh}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-amber-900 bg-[#FEF9C3] hover:bg-amber-200 border border-[#FACC15] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Isi dengan Contoh</span>
          </button>
        </div>

        {/* Simpan ke Excel, Unduh / Cetak & Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSimpanExcel}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Simpan ke Excel</span>
          </button>

          <button
            type="button"
            onClick={onBukaUnduhCetak}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Unduh / Cetak</span>
          </button>

          <button
            type="button"
            onClick={onBukaReset}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
