import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { DataSiswa } from '../types/rapor';
import { unduhTemplateExcel } from '../utils/eksporExcel';
import { bacaWorkbookExcel, HasilBacaExcel } from '../utils/imporExcel';

export type ModeImporExcel = 'tambah' | 'ganti';

interface DialogImporExcelProps {
  terbuka: boolean;
  onTerapkanImpor: (siswaBaru: DataSiswa[], mode: ModeImporExcel) => void;
  onBatal: () => void;
}

export const DialogImporExcel: React.FC<DialogImporExcelProps> = ({
  terbuka,
  onTerapkanImpor,
  onBatal,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bufferFile, setBufferFile] = useState<ArrayBuffer | null>(null);
  const [namaFile, setNamaFile] = useState<string>('');
  const [hasilBaca, setHasilBaca] = useState<HasilBacaExcel | null>(null);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [modeImpor, setModeImpor] = useState<ModeImporExcel>('tambah');
  const [sedangSeret, setSedangSeret] = useState(false);

  useEffect(() => {
    if (!terbuka) {
      setBufferFile(null);
      setNamaFile('');
      setHasilBaca(null);
      setPesanError(null);
      setModeImpor('tambah');
      setSedangSeret(false);
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBatal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [terbuka, onBatal]);

  if (!terbuka) return null;

  const prosesFile = async (file: File) => {
    setPesanError(null);
    setNamaFile(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const hasil = bacaWorkbookExcel(buffer);
      setBufferFile(buffer);
      setHasilBaca(hasil);
    } catch (err) {
      setBufferFile(null);
      setHasilBaca(null);
      setPesanError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan format file valid (.xlsx, .xls, atau .csv).'
      );
    }
  };

  const handlePilihSheet = (sheetBaru: string) => {
    if (!bufferFile) return;
    setPesanError(null);
    try {
      const hasil = bacaWorkbookExcel(bufferFile, sheetBaru);
      setHasilBaca(hasil);
    } catch (err) {
      setHasilBaca(null);
      setPesanError(
        err instanceof Error ? err.message : 'Gagal membaca sheet yang dipilih.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void prosesFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setSedangSeret(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void prosesFile(file);
    }
  };

  const pratinjauSiswa = hasilBaca?.siswaTerdeteksi.slice(0, 5) ?? [];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-impor-excel"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="judul-dialog-impor-excel"
                className="text-base font-bold text-slate-900"
              >
                Tambah Siswa dengan Excel
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Unggah daftar siswa dari file Excel (.xlsx, .xls, atau .csv) beserta nilai jika tersedia.
              </p>
            </div>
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

        {/* Isi Modal */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Panduan & Unduh Template */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-indigo-50/70 border border-indigo-200 rounded-lg p-3.5">
            <div className="text-xs text-indigo-950 space-y-0.5">
              <p className="font-semibold">Format kolom yang dikenali otomatis:</p>
              <p className="text-indigo-800">
                <span className="font-medium">Nama Siswa</span>,{' '}
                <span className="font-medium">L/P</span>, serta kolom nilai opsional{' '}
                <span className="font-medium">LM 1–LM 10, ASLM, ASAS</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => unduhTemplateExcel()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-white hover:bg-indigo-50 border border-indigo-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Unduh Template Excel</span>
            </button>
          </div>

          {/* Area Unggah File */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setSedangSeret(true);
            }}
            onDragLeave={() => setSedangSeret(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer ${
              sedangSeret
                ? 'border-indigo-600 bg-indigo-50/70'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload
              className="w-7 h-7 mx-auto text-indigo-600 mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900">
              {namaFile ? namaFile : 'Klik untuk memilih file Excel atau seret ke sini'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Mendukung .xlsx, .xls, dan .csv tanpa batas jumlah siswa
            </p>
          </div>

          {/* Pesan Error */}
          {pesanError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{pesanError}</span>
            </div>
          )}

          {/* Hasil Deteksi & Pratinjau */}
          {hasilBaca && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{hasilBaca.pesanInfo}</span>
                </div>

                {hasilBaca.namaSheetTersedia.length > 1 && (
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="pilih-sheet-excel"
                      className="text-xs font-medium text-slate-600"
                    >
                      Pilih Sheet:
                    </label>
                    <select
                      id="pilih-sheet-excel"
                      value={hasilBaca.sheetAktif}
                      onChange={(e) => handlePilihSheet(e.target.value)}
                      className="h-8 px-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-900"
                    >
                      {hasilBaca.namaSheetTersedia.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Tabel Pratinjau */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="py-2 px-2.5 text-center w-10">No</th>
                      <th className="py-2 px-2.5 text-left">Nama Siswa</th>
                      <th className="py-2 px-2.5 text-center w-14">L/P</th>
                      <th className="py-2 px-2.5 text-center">Nilai Terdeteksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pratinjauSiswa.map((s, i) => {
                      const jumlahNilaiTerisi = Object.values(s.nilai).filter(
                        (v) => v.trim() !== ''
                      ).length;
                      return (
                        <tr
                          key={s.id}
                          className="border-b last:border-b-0 border-slate-100"
                        >
                          <td className="py-1.5 px-2.5 text-center text-slate-500 tabular-nums">
                            {i + 1}
                          </td>
                          <td className="py-1.5 px-2.5 font-medium text-slate-900">
                            {s.nama || '(Tanpa nama)'}
                          </td>
                          <td className="py-1.5 px-2.5 text-center text-slate-700">
                            {s.lp || '-'}
                          </td>
                          <td className="py-1.5 px-2.5 text-center text-slate-600 tabular-nums">
                            {jumlahNilaiTerisi > 0
                              ? `${jumlahNilaiTerisi} kolom nilai`
                              : 'Belum ada nilai'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {hasilBaca.siswaTerdeteksi.length > 5 && (
                  <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 tabular-nums">
                    ...dan {hasilBaca.siswaTerdeteksi.length - 5} siswa lainnya
                  </div>
                )}
              </div>

              {/* Pilihan Mode Impor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    modeImpor === 'tambah'
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="mode-impor-excel"
                    checked={modeImpor === 'tambah'}
                    onChange={() => setModeImpor('tambah')}
                    className="mt-0.5 accent-indigo-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Tambahkan ke daftar saat ini
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Mengisi baris kosong yang tersedia lalu menambah baris baru secara otomatis.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    modeImpor === 'ganti'
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="mode-impor-excel"
                    checked={modeImpor === 'ganti'}
                    onChange={() => setModeImpor('ganti')}
                    className="mt-0.5 accent-indigo-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Ganti seluruh daftar siswa
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Menyesuaikan jumlah baris tabel persis dengan jumlah siswa di file Excel.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!hasilBaca}
            onClick={() => {
              if (hasilBaca) {
                onTerapkanImpor(hasilBaca.siswaTerdeteksi, modeImpor);
              }
            }}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer"
          >
            {hasilBaca
              ? `Impor ${hasilBaca.siswaTerdeteksi.length} Siswa`
              : 'Impor Siswa'}
          </button>
        </div>
      </div>
    </div>
  );
};
