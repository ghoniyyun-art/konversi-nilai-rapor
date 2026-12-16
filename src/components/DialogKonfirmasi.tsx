import React, { useEffect } from 'react';
import { AlertTriangle, BookOpen, RotateCcw, Trash2, Users, X } from 'lucide-react';

interface DialogHapusSiswaProps {
  terbuka: boolean;
  namaSiswa: string;
  nomorUrut: number;
  onKonfirmasi: () => void;
  onBatal: () => void;
}

export const DialogHapusSiswa: React.FC<DialogHapusSiswaProps> = ({
  terbuka,
  namaSiswa,
  nomorUrut,
  onKonfirmasi,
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

  if (!terbuka) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-hapus"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
              <Trash2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="judul-dialog-hapus" className="text-base font-bold text-slate-900">
                Yakin hapus siswa ini?
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Baris #{nomorUrut}
                {namaSiswa.trim() ? ` (${namaSiswa.trim()})` : ' (Tanpa nama)'} akan dihapus permanen.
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

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onKonfirmasi}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
          >
            Hapus Siswa
          </button>
        </div>
      </div>
    </div>
  );
};

interface DialogResetProps {
  terbuka: boolean;
  onKosongkanNilai: () => void;
  onResetTotal: () => void;
  onBatal: () => void;
}

export const DialogReset: React.FC<DialogResetProps> = ({
  terbuka,
  onKosongkanNilai,
  onResetTotal,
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

  if (!terbuka) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-reset"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="judul-dialog-reset" className="text-base font-bold text-slate-900">
                Konfirmasi Reset Data
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Pilih tindakan reset yang ingin Anda lakukan. Tindakan ini tidak dapat dibatalkan.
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

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onKosongkanNilai}
            className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors cursor-pointer"
          >
            <p className="text-sm font-semibold text-slate-900">
              Kosongkan semua nilai
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Menghapus semua angka LM, ASLM, dan ASAS. Daftar nama siswa, L/P, dan pengaturan persentase/konversi tetap dipertahankan.
            </p>
          </button>

          <button
            type="button"
            onClick={onResetTotal}
            className="w-full text-left p-3.5 rounded-lg border border-rose-200 hover:border-rose-400 hover:bg-rose-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-rose-700" aria-hidden="true" />
              <p className="text-sm font-semibold text-rose-800">
                Reset total ke kondisi awal
              </p>
            </div>
            <p className="text-xs text-rose-700/90 mt-0.5">
              Mengembalikan tabel menjadi 30 baris kosong dan pengaturan ke nilai standar (40%/30%/30%, KKM 70, Tertinggi 90).
            </p>
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
};

interface DialogIsiContohProps {
  terbuka: boolean;
  onKonfirmasi: () => void;
  onBatal: () => void;
}

export const DialogIsiContoh: React.FC<DialogIsiContohProps> = ({
  terbuka,
  onKonfirmasi,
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

  if (!terbuka) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-contoh"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="judul-dialog-contoh" className="text-base font-bold text-slate-900">
                Isi Tabel dengan Data Contoh?
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Data siswa dan nilai yang saat ini sudah terisi akan diganti dengan 12 data contoh untuk simulasi perhitungan rapor.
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

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onKonfirmasi}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
          >
            Isi dengan Contoh
          </button>
        </div>
      </div>
    </div>
  );
};

interface DialogKurangiBarisProps {
  terbuka: boolean;
  jumlahSekarang: number;
  jumlahTarget: number | null;
  onKonfirmasi: () => void;
  onBatal: () => void;
}

export const DialogKurangiBaris: React.FC<DialogKurangiBarisProps> = ({
  terbuka,
  jumlahSekarang,
  jumlahTarget,
  onKonfirmasi,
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

  if (!terbuka || jumlahTarget === null) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-dialog-kurangi"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="judul-dialog-kurangi" className="text-base font-bold text-slate-900">
                Kurangi Jumlah Siswa?
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Baris #{jumlahTarget + 1} sampai #{jumlahSekarang} masih berisi data. Mengubah jumlah siswa menjadi {jumlahTarget} akan menghapus data pada baris tersebut.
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

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onBatal}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onKonfirmasi}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
          >
            Tetap Kurangi
          </button>
        </div>
      </div>
    </div>
  );
};
