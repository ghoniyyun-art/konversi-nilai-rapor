import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';
import { RingkasanStatistikData } from '../types/rapor';
import { formatAngkaId } from '../utils/perhitungan';

interface RingkasanStatistikProps {
  statistik: RingkasanStatistikData;
  kkm: number;
}

export const RingkasanStatistik: React.FC<RingkasanStatistikProps> = ({
  statistik,
  kkm,
}) => {
  const [panelRemedialTerbuka, setPanelRemedialTerbuka] = useState(false);
  const adaSiswaDinilai = statistik.jumlahSiswaDinilai > 0;

  return (
    <section
      aria-label="Ringkasan Statistik Nilai Rapor"
      className="space-y-3"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Nilai Rapor Tertinggi
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-700 tabular-nums">
            {adaSiswaDinilai ? formatAngkaId(statistik.nilaiTertinggi, 0) : '-'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Nilai Rapor Terendah
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {adaSiswaDinilai ? formatAngkaId(statistik.nilaiTerendah, 0) : '-'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Rata-rata Nilai Rapor Kelas
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {adaSiswaDinilai ? formatAngkaId(statistik.rataRataKelas, 1) : '-'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Rata-rata Nilai Asli Kelas
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-800 tabular-nums">
            {adaSiswaDinilai
              ? formatAngkaId(statistik.rataRataNilaiAsliKelas, 1)
              : '-'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Siswa Dinilai</p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {statistik.jumlahSiswaDinilai}
            </p>
            <span className="text-xs text-slate-500 tabular-nums">
              / {statistik.jumlahTotalBaris} baris
            </span>
          </div>
        </div>

        <div
          className={`border rounded-xl p-3.5 shadow-sm ${
            statistik.jumlahBelumLengkap > 0
              ? 'bg-slate-100 border-slate-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <p className="text-xs font-medium text-slate-600">Belum Lengkap</p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <p className="text-2xl font-bold text-slate-800 tabular-nums">
              {statistik.jumlahBelumLengkap}
            </p>
            <span className="text-xs font-medium text-slate-600">siswa</span>
          </div>
        </div>

        <div
          className={`col-span-2 sm:col-span-1 border rounded-xl p-3.5 shadow-sm ${
            statistik.jumlahPerluRemedial > 0
              ? 'bg-rose-50 border-rose-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              statistik.jumlahPerluRemedial > 0
                ? 'text-rose-800'
                : 'text-slate-500'
            }`}
          >
            Perlu Remedial (Asli &lt; {kkm})
          </p>
          <div className="mt-1 flex items-center gap-2">
            <p
              className={`text-2xl font-bold tabular-nums ${
                statistik.jumlahPerluRemedial > 0
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              {statistik.jumlahPerluRemedial}
            </p>
            {statistik.jumlahPerluRemedial > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>siswa</span>
              </span>
            ) : adaSiswaDinilai ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tuntas semua</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Menunggu</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Panel Daftar Siswa Perlu Remedial (Bisa Dibuka-Tutup) */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setPanelRemedialTerbuka((prev) => !prev)}
          aria-expanded={panelRemedialTerbuka}
          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                statistik.jumlahPerluRemedial > 0
                  ? 'text-rose-600'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm font-semibold text-slate-800">
              Daftar Siswa Perlu Remedial (Nilai Asli Total &lt; {kkm})
            </span>
            <span
              className={`text-xs font-bold tabular-nums ${
                statistik.jumlahPerluRemedial > 0
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              · {statistik.jumlahPerluRemedial} siswa
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 shrink-0">
            <span>{panelRemedialTerbuka ? 'Tutup' : 'Lihat Daftar'}</span>
            {panelRemedialTerbuka ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {panelRemedialTerbuka && (
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70">
            {statistik.daftarSiswaRemedial.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-600">
                {adaSiswaDinilai
                  ? `Tidak ada siswa yang perlu remedial. Seluruh siswa yang dinilai telah mencapai KKM nilai asli (≥ ${kkm}).`
                  : 'Belum ada siswa dengan data lengkap untuk dievaluasi.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {statistik.daftarSiswaRemedial.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-white border border-rose-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.nomor}. {item.nama}
                      </p>
                      <p className="text-rose-700 tabular-nums mt-0.5">
                        Nilai Asli Total:{' '}
                        <span className="font-bold">
                          {formatAngkaId(item.nilaiAsliTotal, 1)}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-slate-500">Nilai Rapor</p>
                      <p className="font-bold text-slate-900 tabular-nums">
                        {item.nilaiRapor !== null
                          ? formatAngkaId(item.nilaiRapor, 0)
                          : '-'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
