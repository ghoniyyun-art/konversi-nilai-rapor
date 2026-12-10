import React, { useEffect, useMemo } from 'react';
import {
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Printer,
  Table2,
  X,
} from 'lucide-react';
import {
  DataSiswa,
  FormatDokumenRapor,
  HasilSiswa,
  IdentitasRaporData,
  OpsiEksporDokumen,
  PengaturanKonversiData,
  PengaturanPersentaseData,
  UkuranKertasRapor,
} from '../types/rapor';
import {
  apakahBarisSiswaKosong,
  buatNamaFileEkspor,
} from '../utils/perhitungan';
import { DokumenCetak } from './DokumenCetak';

interface DialogUnduhCetakProps {
  terbuka: boolean;
  opsi: OpsiEksporDokumen;
  onChangeOpsi: (baru: OpsiEksporDokumen) => void;
  daftarSiswa: DataSiswa[];
  daftarHasil: HasilSiswa[];
  persentase: PengaturanPersentaseData;
  konversiCfg: PengaturanKonversiData;
  identitas: IdentitasRaporData;
  onUnduhExcel: () => void;
  onUnduhPDF: () => void;
  onUnduhCSV: () => void;
  onCetak: () => void;
  onBatal: () => void;
}

export const DialogUnduhCetak: React.FC<DialogUnduhCetakProps> = ({
  terbuka,
  opsi,
  onChangeOpsi,
  daftarSiswa,
  daftarHasil,
  persentase,
  konversiCfg,
  identitas,
  onUnduhExcel,
  onUnduhPDF,
  onUnduhCSV,
  onCetak,
  onBatal,
}) => {
  useEffect(() => {
    if (!terbuka) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBatal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [terbuka, onBatal]);

  const jumlahSiswaEkspor = useMemo(
    () => daftarSiswa.filter((s) => !apakahBarisSiswaKosong(s)).length,
    [daftarSiswa]
  );

  if (!terbuka) return null;

  const setFormat = (formatIsi: FormatDokumenRapor) =>
    onChangeOpsi({ ...opsi, formatIsi });

  const setUkuran = (ukuranKertas: UkuranKertasRapor) =>
    onChangeOpsi({ ...opsi, ukuranKertas });

  const setPredikat = (
    patch: Partial<OpsiEksporDokumen['predikat']>
  ) =>
    onChangeOpsi({
      ...opsi,
      predikat: { ...opsi.predikat, ...patch },
    });

  const handleUbahBatas = (kunci: 'batasA' | 'batasB', raw: string) => {
    const angka = Number(raw);
    if (!Number.isFinite(angka)) return;
    const clamped = Math.min(100, Math.max(0, angka));
    setPredikat({ [kunci]: clamped });
  };

  const namaFileContoh = buatNamaFileEkspor(identitas, 'xlsx');

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-unduh-cetak"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div>
            <h3
              id="judul-dialog-unduh-cetak"
              className="text-base font-bold text-slate-900"
            >
              Unduh &amp; Cetak Dokumen Nilai Rapor
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Atur format laporan, pratinjau tata letak, lalu unduh Excel, PDF, CSV, atau cetak langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={onBatal}
            aria-label="Tutup dialog"
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Konten 2 Kolom: Pengaturan + Pratinjau */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Kolom Kiri: Pengaturan Ekspor */}
          <div className="lg:col-span-5 space-y-4">
            {/* A. Pilihan Format Isi */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                1. Pilih Format Isi
              </p>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  opsi.formatIsi === 'ringkas'
                    ? 'border-indigo-600 bg-indigo-50/60'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="format-isi-rapor"
                  checked={opsi.formatIsi === 'ringkas'}
                  onChange={() => setFormat('ringkas')}
                  className="mt-0.5 accent-indigo-700"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Daftar Nilai Rapor (Ringkas)
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    No, Nama Siswa, L/P, dan Nilai Rapor. Cocok diserahkan ke wali kelas / input e-Rapor (Portrait).
                  </p>
                </div>
              </label>

              {opsi.formatIsi === 'ringkas' && (
                <label className="ml-4 flex items-center gap-2.5 p-2.5 rounded-lg border border-indigo-200 bg-indigo-50/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={opsi.sertakanAsliDanKeterangan}
                    onChange={(e) =>
                      onChangeOpsi({
                        ...opsi,
                        sertakanAsliDanKeterangan: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Sertakan Nilai Asli Total dan Keterangan
                  </span>
                </label>
              )}

              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  opsi.formatIsi === 'lengkap'
                    ? 'border-indigo-600 bg-indigo-50/60'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="format-isi-rapor"
                  checked={opsi.formatIsi === 'lengkap'}
                  onChange={() => setFormat('lengkap')}
                  className="mt-0.5 accent-indigo-700"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Rekap Lengkap
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Semua kolom Nilai Asli, Nilai Konversi, Nilai Asli Total, Nilai Rapor, dan Keterangan (Landscape).
                  </p>
                </div>
              </label>
            </div>

            {/* Opsi Predikat */}
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opsi.predikat.tampilkanPredikat}
                  onChange={(e) =>
                    setPredikat({ tampilkanPredikat: e.target.checked })
                  }
                  className="w-4 h-4 accent-indigo-700 rounded"
                />
                <span className="text-sm font-semibold text-slate-900">
                  Tampilkan kolom Predikat
                </span>
              </label>

              {opsi.predikat.tampilkanPredikat && (
                <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label
                      htmlFor="predikat-batas-a"
                      className="block font-medium text-slate-700 mb-1"
                    >
                      Batas A (≥)
                    </label>
                    <input
                      id="predikat-batas-a"
                      type="number"
                      min={0}
                      max={100}
                      value={opsi.predikat.batasA}
                      onChange={(e) => handleUbahBatas('batasA', e.target.value)}
                      className="w-full h-8 px-2 bg-white border border-slate-300 rounded-md font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="predikat-batas-b"
                      className="block font-medium text-slate-700 mb-1"
                    >
                      Batas B (≥)
                    </label>
                    <input
                      id="predikat-batas-b"
                      type="number"
                      min={0}
                      max={100}
                      value={opsi.predikat.batasB}
                      onChange={(e) => handleUbahBatas('batasB', e.target.value)}
                      className="w-full h-8 px-2 bg-white border border-slate-300 rounded-md font-semibold tabular-nums"
                    />
                  </div>
                  <p className="col-span-2 text-[11px] text-slate-600 tabular-nums">
                    C: {konversiCfg.nilaiTerendah}–{Math.max(konversiCfg.nilaiTerendah, opsi.predikat.batasB - 1)} · D: &lt; {konversiCfg.nilaiTerendah} (di bawah KKM)
                  </p>
                </div>
              )}
            </div>

            {/* Ukuran Kertas */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                2. Ukuran Kertas &amp; Orientasi
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUkuran('A4')}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    opsi.ukuranKertas === 'A4'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <p className="text-xs font-bold">A4</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    210 × 297 mm
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setUkuran('F4')}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    opsi.ukuranKertas === 'F4'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <p className="text-xs font-bold">F4 / Folio</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    210 × 330 mm
                  </p>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Orientasi otomatis:{' '}
                <span className="font-semibold text-slate-700">
                  {opsi.formatIsi === 'ringkas' ? 'Portrait' : 'Landscape'}
                </span>{' '}
                · Siswa diekspor:{' '}
                <span className="font-semibold text-slate-700 tabular-nums">
                  {jumlahSiswaEkspor} baris
                </span>
              </p>
            </div>

            {/* Info Nama File */}
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <p className="font-semibold text-slate-800">Nama file otomatis:</p>
              <p className="font-mono-tabular text-[11px] text-indigo-800 break-all">
                {namaFileContoh}
              </p>
            </div>

            {jumlahSiswaEkspor === 0 && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Belum ada siswa yang memiliki nama atau nilai. Baris kosong tidak ikut diekspor.
                </span>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Pratinjau Dokumen */}
          <div className="lg:col-span-7 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Pratinjau Dokumen
              </p>
              <span className="text-xs text-slate-500">
                {opsi.ukuranKertas} · {opsi.formatIsi === 'ringkas' ? 'Portrait' : 'Landscape'}
              </span>
            </div>

            <div className="flex-1 bg-slate-100 border border-slate-200 rounded-xl p-3 overflow-auto max-h-[54vh]">
              <DokumenCetak
                daftarSiswa={daftarSiswa}
                daftarHasil={daftarHasil}
                persentase={persentase}
                konversiCfg={konversiCfg}
                identitas={identitas}
                opsi={opsi}
                mode="preview"
              />
            </div>
          </div>
        </div>

        {/* Footer Tombol Unduh & Cetak */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[42px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
          >
            Tutup
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={jumlahSiswaEkspor === 0}
              onClick={onUnduhCSV}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Table2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Unduh CSV</span>
            </button>

            <button
              type="button"
              disabled={jumlahSiswaEkspor === 0}
              onClick={onUnduhExcel}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Unduh Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              disabled={jumlahSiswaEkspor === 0}
              onClick={onUnduhPDF}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              disabled={jumlahSiswaEkspor === 0}
              onClick={onCetak}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cetak</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
