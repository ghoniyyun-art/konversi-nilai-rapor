import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { IdentitasRaporData, SemesterRapor } from '../types/rapor';

interface IdentitasRaporProps {
  nilai: IdentitasRaporData;
  onChange: (baru: IdentitasRaporData) => void;
}

export const IdentitasRapor: React.FC<IdentitasRaporProps> = ({
  nilai,
  onChange,
}) => {
  const [terbuka, setTerbuka] = useState(false);

  const handleUbah = <K extends keyof IdentitasRaporData>(
    kunci: K,
    val: IdentitasRaporData[K]
  ) => {
    onChange({ ...nilai, [kunci]: val });
  };

  const ringkasanParts = [
    nilai.namaSekolah.trim(),
    nilai.mataPelajaran.trim(),
    nilai.kelas.trim(),
    nilai.mataPelajaran.trim() || nilai.kelas.trim() || nilai.tahunPelajaran.trim()
      ? `${nilai.semester}${nilai.tahunPelajaran.trim() ? ` ${nilai.tahunPelajaran.trim()}` : ''}`
      : '',
  ].filter(Boolean);

  return (
    <section
      aria-labelledby="judul-identitas-rapor"
      className="no-print bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setTerbuka((prev) => !prev)}
        aria-expanded={terbuka}
        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="judul-identitas-rapor"
              className="text-sm font-bold text-slate-900"
            >
              Identitas Rapor
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {ringkasanParts.length > 0
                ? ringkasanParts.join(' · ')
                : 'Lengkapi kop dokumen sekolah, guru, dan penandatanganan untuk hasil unduhan/cetak'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 shrink-0">
          <span>{terbuka ? 'Tutup' : 'Isi Identitas'}</span>
          {terbuka ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {terbuka && (
        <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-200 bg-slate-50/40">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label
                htmlFor="id-nama-sekolah"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nama Sekolah
              </label>
              <input
                id="id-nama-sekolah"
                type="text"
                value={nilai.namaSekolah}
                onChange={(e) => handleUbah('namaSekolah', e.target.value)}
                placeholder="mis. SMP Negeri 1 Nusantara"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="id-mata-pelajaran"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Mata Pelajaran
              </label>
              <input
                id="id-mata-pelajaran"
                type="text"
                value={nilai.mataPelajaran}
                onChange={(e) => handleUbah('mataPelajaran', e.target.value)}
                placeholder="mis. Matematika"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="id-kelas"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Kelas
              </label>
              <input
                id="id-kelas"
                type="text"
                value={nilai.kelas}
                onChange={(e) => handleUbah('kelas', e.target.value)}
                placeholder="mis. VII A"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="id-semester"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Semester
                </label>
                <select
                  id="id-semester"
                  value={nilai.semester}
                  onChange={(e) =>
                    handleUbah('semester', e.target.value as SemesterRapor)
                  }
                  className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="id-tahun-pelajaran"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tahun Pelajaran
                </label>
                <input
                  id="id-tahun-pelajaran"
                  type="text"
                  value={nilai.tahunPelajaran}
                  onChange={(e) => handleUbah('tahunPelajaran', e.target.value)}
                  placeholder="2026/2027"
                  className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="id-nama-guru"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nama Guru Mata Pelajaran
              </label>
              <input
                id="id-nama-guru"
                type="text"
                value={nilai.namaGuru}
                onChange={(e) => handleUbah('namaGuru', e.target.value)}
                placeholder="mis. Budi Santoso, S.Pd."
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="id-nip-guru"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                NIP Guru
              </label>
              <input
                id="id-nip-guru"
                type="text"
                value={nilai.nipGuru}
                onChange={(e) => handleUbah('nipGuru', e.target.value)}
                placeholder="mis. 19850101 201001 1 001"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="id-nama-kepsek"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nama Kepala Sekolah
              </label>
              <input
                id="id-nama-kepsek"
                type="text"
                value={nilai.namaKepalaSekolah}
                onChange={(e) => handleUbah('namaKepalaSekolah', e.target.value)}
                placeholder="mis. Dra. Siti Aminah, M.Pd."
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="id-nip-kepsek"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                NIP Kepala Sekolah
              </label>
              <input
                id="id-nip-kepsek"
                type="text"
                value={nilai.nipKepalaSekolah}
                onChange={(e) => handleUbah('nipKepalaSekolah', e.target.value)}
                placeholder="mis. 19720512 199803 2 004"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label
                htmlFor="id-tempat-ttd"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tempat Penandatanganan
              </label>
              <input
                id="id-tempat-ttd"
                type="text"
                value={nilai.tempatTtd}
                onChange={(e) => handleUbah('tempatTtd', e.target.value)}
                placeholder="mis. Jakarta"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label
                htmlFor="id-tanggal-ttd"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tanggal Penandatanganan
              </label>
              <input
                id="id-tanggal-ttd"
                type="text"
                value={nilai.tanggalTtd}
                onChange={(e) => handleUbah('tanggalTtd', e.target.value)}
                placeholder="mis. 10 Desember 2026"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
