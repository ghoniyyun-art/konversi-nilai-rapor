import React, { useMemo } from 'react';
import {
  DAFTAR_LM,
  DataSiswa,
  HasilSiswa,
  IdentitasRaporData,
  OpsiEksporDokumen,
  PengaturanKonversiData,
  PengaturanPersentaseData,
} from '../types/rapor';
import {
  apakahBarisSiswaKosong,
  formatAngkaId,
  formatCatatanMetodeEkspor,
  formatTeksKeterangan,
  hitungPredikat,
  hitungRingkasanStatistik,
  parseNilaiInput,
} from '../utils/perhitungan';

interface DokumenCetakProps {
  daftarSiswa: DataSiswa[];
  daftarHasil: HasilSiswa[];
  persentase: PengaturanPersentaseData;
  konversiCfg: PengaturanKonversiData;
  identitas: IdentitasRaporData;
  opsi: OpsiEksporDokumen;
  mode: 'preview' | 'print';
}

const SEMUA_KUNCI = [...DAFTAR_LM, 'aslm', 'asas'] as const;

export const DokumenCetak: React.FC<DokumenCetakProps> = ({
  daftarSiswa,
  daftarHasil,
  persentase,
  konversiCfg,
  identitas,
  opsi,
  mode,
}) => {
  const isRingkas = opsi.formatIsi === 'ringkas';
  const tampilAsliDanKet = !isRingkas || opsi.sertakanAsliDanKeterangan;
  const tampilPredikat = opsi.predikat.tampilkanPredikat;

  const { barisEkspor, statistik } = useMemo(() => {
    const baris: { nomor: number; siswa: DataSiswa; hasil: HasilSiswa }[] = [];
    daftarSiswa.forEach((siswa, idx) => {
      if (!apakahBarisSiswaKosong(siswa)) {
        baris.push({
          nomor: baris.length + 1,
          siswa,
          hasil: daftarHasil[idx],
        });
      }
    });
    return {
      barisEkspor: baris,
      statistik: hitungRingkasanStatistik(
        baris.map((b) => b.hasil),
        baris.map((b) => b.siswa)
      ),
    };
  }, [daftarSiswa, daftarHasil]);

  const adaSiswaDinilai = statistik.jumlahSiswaDinilai > 0;
  const adaBelumLengkap = statistik.jumlahBelumLengkap > 0;
  const barisTampil = mode === 'preview' ? barisEkspor.slice(0, 12) : barisEkspor;

  const tempatTgl = (() => {
    const t = identitas.tempatTtd.trim();
    const tgl = identitas.tanggalTtd.trim();
    if (t && tgl) return `${t}, ${tgl}`;
    if (t) return t;
    if (tgl) return tgl;
    return '........................, ....................';
  })();

  const sizeCss =
    opsi.ukuranKertas === 'A4'
      ? `A4 ${isRingkas ? 'portrait' : 'landscape'}`
      : `210mm 330mm ${isRingkas ? 'portrait' : 'landscape'}`;

  const catatanMetode = formatCatatanMetodeEkspor(persentase, konversiCfg);

  return (
    <div
      className={
        mode === 'print'
          ? 'hidden print-only text-slate-900 bg-white'
          : 'bg-white text-slate-900 p-4 sm:p-5 border border-slate-200 rounded-lg shadow-xs text-[11px]'
      }
    >
      {mode === 'print' && (
        <style>{`
          @media print {
            @page {
              size: ${sizeCss};
              margin: 12mm 10mm 15mm 10mm;
              @bottom-right {
                content: "Halaman " counter(page) " dari " counter(pages);
                font-size: 8pt;
                color: #475569;
              }
            }
          }
        `}</style>
      )}

      {/* Judul Dokumen */}
      <h1
        className={`text-center font-bold uppercase tracking-wide text-slate-900 ${
          mode === 'print' ? 'text-sm mb-3' : 'text-xs sm:text-sm mb-2.5'
        }`}
      >
        {isRingkas ? 'DAFTAR NILAI RAPOR' : 'REKAPITULASI KONVERSI NILAI RAPOR'}
      </h1>

      {/* Blok Identitas 2 Kolom Tanpa Garis */}
      <div
        className={`grid grid-cols-[115px_1fr] gap-y-0.5 text-slate-900 ${
          mode === 'print' ? 'text-[10pt] mb-2.5' : 'text-[11px] mb-2'
        }`}
      >
        <span>Nama Sekolah</span>
        <span>: {identitas.namaSekolah.trim() || '-'}</span>

        <span>Mata Pelajaran</span>
        <span>: {identitas.mataPelajaran.trim() || '-'}</span>

        <span>Kelas</span>
        <span>: {identitas.kelas.trim() || '-'}</span>

        <span>Semester</span>
        <span>: {identitas.semester}</span>

        <span>Tahun Pelajaran</span>
        <span>: {identitas.tahunPelajaran.trim() || '-'}</span>
      </div>

      {/* Keterangan Bobot & Metode di atas tabel untuk Format Lengkap */}
      {!isRingkas && (
        <p
          className={`italic text-slate-700 mb-2 ${
            mode === 'print' ? 'text-[8.5pt]' : 'text-[10px]'
          }`}
        >
          {catatanMetode}
        </p>
      )}

      {/* Tabel Utama Dokumen */}
      {barisTampil.length === 0 ? (
        <div className="border border-slate-800 p-4 text-center text-slate-500 text-xs">
          Belum ada data siswa yang terisi.
        </div>
      ) : (
        <div className={mode === 'preview' ? 'overflow-x-auto' : ''}>
          <table
            className={`w-full border-collapse border border-slate-900 ${
              mode === 'print'
                ? isRingkas
                  ? 'text-[9.5pt] print-doc-table'
                  : 'text-[6.8pt] print-doc-table print-doc-table-wide'
                : isRingkas
                ? 'text-[11px]'
                : 'text-[9px]'
            }`}
          >
            <thead>
              {isRingkas ? (
                <tr className="bg-slate-200 text-slate-900 font-bold">
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-9">
                    No
                  </th>
                  <th className="border border-slate-900 px-2.5 py-1.5 text-left">
                    Nama Siswa
                  </th>
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-12">
                    L/P
                  </th>
                  {tampilAsliDanKet && (
                    <th className="border border-slate-900 px-2 py-1.5 text-center w-24">
                      Nilai Asli Total
                    </th>
                  )}
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-20">
                    Nilai Rapor
                  </th>
                  {tampilAsliDanKet && (
                    <th className="border border-slate-900 px-2 py-1.5 text-center w-28">
                      Keterangan
                    </th>
                  )}
                  {tampilPredikat && (
                    <th className="border border-slate-900 px-2 py-1.5 text-center w-16">
                      Predikat
                    </th>
                  )}
                </tr>
              ) : (
                <>
                  <tr className="font-bold text-slate-900">
                    <th
                      colSpan={3}
                      className="border border-slate-900 bg-slate-200 px-1 py-1 text-center"
                    >
                      IDENTITAS
                    </th>
                    <th
                      colSpan={12}
                      className="border border-slate-900 bg-slate-100 px-1 py-1 text-center"
                    >
                      NILAI ASLI
                    </th>
                    <th
                      colSpan={12}
                      className="border border-slate-900 bg-[#FEF9C3] px-1 py-1 text-center print-yellow"
                    >
                      NILAI KONVERSI
                    </th>
                    <th
                      colSpan={3}
                      className="border border-slate-900 bg-[#FEF08A] px-1 py-1 text-center print-yellow"
                    >
                      NILAI RAPOR
                    </th>
                    {tampilPredikat && (
                      <th
                        rowSpan={2}
                        className="border border-slate-900 bg-slate-100 px-1 py-1 text-center"
                      >
                        Predikat
                      </th>
                    )}
                  </tr>
                  <tr className="font-bold text-slate-900">
                    <th className="border border-slate-900 bg-slate-100 px-1 py-1 text-center">
                      No
                    </th>
                    <th className="border border-slate-900 bg-slate-100 px-1.5 py-1 text-left">
                      Nama Siswa
                    </th>
                    <th className="border border-slate-900 bg-slate-100 px-1 py-1 text-center">
                      L/P
                    </th>
                    {DAFTAR_LM.map((_, i) => (
                      <th
                        key={`p-asli-${i}`}
                        className="border border-slate-900 bg-slate-100 px-0.5 py-1 text-center"
                      >
                        LM{i + 1}
                      </th>
                    ))}
                    <th className="border border-slate-900 bg-slate-100 px-0.5 py-1 text-center">
                      ASLM
                    </th>
                    <th className="border border-slate-900 bg-slate-100 px-0.5 py-1 text-center">
                      ASAS
                    </th>
                    {DAFTAR_LM.map((_, i) => (
                      <th
                        key={`p-konv-${i}`}
                        className="border border-slate-900 bg-[#FEF9C3] px-0.5 py-1 text-center print-yellow"
                      >
                        LM{i + 1}
                      </th>
                    ))}
                    <th className="border border-slate-900 bg-[#FEF9C3] px-0.5 py-1 text-center print-yellow">
                      ASLM
                    </th>
                    <th className="border border-slate-900 bg-[#FEF9C3] px-0.5 py-1 text-center print-yellow">
                      ASAS
                    </th>
                    <th className="border border-slate-900 bg-[#FEF9C3] px-1 py-1 text-center print-yellow">
                      Asli Total
                    </th>
                    <th className="border border-slate-900 bg-[#FEF08A] px-1 py-1 text-center print-yellow">
                      Rapor
                    </th>
                    <th className="border border-slate-900 bg-[#FEF9C3] px-1 py-1 text-center print-yellow">
                      Keterangan
                    </th>
                  </tr>
                </>
              )}
            </thead>
            <tbody>
              {barisTampil.map(({ nomor, siswa, hasil }) => {
                const diBawahKKM = hasil?.diBawahKKM ?? false;
                const belumLengkap = hasil?.belumLengkap ?? false;
                const teksRapor =
                  !belumLengkap &&
                  hasil?.nilaiRapor !== null &&
                  hasil?.nilaiRapor !== undefined
                    ? formatAngkaId(hasil.nilaiRapor, 0)
                    : '-';
                const teksAsliTotal =
                  !belumLengkap &&
                  hasil?.nilaiAsliTotal !== null &&
                  hasil?.nilaiAsliTotal !== undefined
                    ? formatAngkaId(hasil.nilaiAsliTotal, 1)
                    : '-';
                const ketTeks = formatTeksKeterangan(
                  hasil?.statusKeterangan ?? 'kosong'
                );
                const perluRemedial = hasil?.perluRemedial ?? false;
                const predikat = hitungPredikat(
                  belumLengkap ? null : hasil?.nilaiRapor ?? null,
                  konversiCfg.nilaiTerendah,
                  opsi.predikat
                );

                return (
                  <tr key={siswa.id} className="break-inside-avoid">
                    <td className="border border-slate-900 px-1 py-1 text-center tabular-nums">
                      {nomor}
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1 text-left">
                      {siswa.nama || '-'}
                    </td>
                    <td className="border border-slate-900 px-1 py-1 text-center">
                      {siswa.lp || '-'}
                    </td>

                    {!isRingkas && (
                      <>
                        {SEMUA_KUNCI.map((k) => {
                          const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
                          return (
                            <td
                              key={`a-${k}`}
                              className="border border-slate-900 px-0.5 py-1 text-center tabular-nums"
                            >
                              {parsed.kosong || parsed.angka === null
                                ? ''
                                : formatAngkaId(parsed.angka, 2)}
                            </td>
                          );
                        })}
                        {SEMUA_KUNCI.map((k) => {
                          const kVal = hasil?.konversi[k] ?? null;
                          return (
                            <td
                              key={`k-${k}`}
                              className="border border-slate-900 bg-[#FEF9C3] px-0.5 py-1 text-center tabular-nums print-yellow"
                            >
                              {kVal === null ? '-' : formatAngkaId(kVal, 1)}
                            </td>
                          );
                        })}
                      </>
                    )}

                    {tampilAsliDanKet && (
                      <td
                        className={`border border-slate-900 px-1 py-1 text-center tabular-nums ${
                          isRingkas ? '' : 'bg-[#FEF9C3] print-yellow'
                        }`}
                      >
                        {teksAsliTotal}
                      </td>
                    )}

                    <td
                      className={`border border-slate-900 px-1 py-1 text-center font-bold tabular-nums ${
                        diBawahKKM
                          ? 'text-rose-700 bg-rose-50 print-kkm-alert'
                          : isRingkas
                          ? 'text-slate-900'
                          : 'bg-[#FEF08A] text-slate-900 print-yellow'
                      }`}
                    >
                      {teksRapor}
                    </td>

                    {tampilAsliDanKet && (
                      <td
                        className={`border border-slate-900 px-1 py-1 text-center font-semibold ${
                          perluRemedial
                            ? 'bg-rose-50 text-rose-700 print-kkm-alert'
                            : hasil?.statusKeterangan === 'tuntas'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'text-slate-600'
                        }`}
                      >
                        {ketTeks}
                      </td>
                    )}

                    {tampilPredikat && (
                      <td
                        className={`border border-slate-900 px-1 py-1 text-center font-bold ${
                          diBawahKKM ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {predikat}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {mode === 'preview' && barisEkspor.length > 12 && (
            <p className="text-[10px] text-slate-500 mt-1 italic tabular-nums">
              Pratinjau menampilkan 12 dari {barisEkspor.length} siswa yang akan diekspor.
            </p>
          )}
        </div>
      )}

      {/* Ringkasan Satu Baris & Catatan Metode */}
      <div
        className={`mt-2.5 space-y-0.5 ${
          mode === 'print' ? 'text-[9pt]' : 'text-[10.5px]'
        }`}
      >
        <p className="font-semibold text-slate-900 tabular-nums">
          Nilai Tertinggi:{' '}
          {adaSiswaDinilai ? formatAngkaId(statistik.nilaiTertinggi, 0) : '-'}{' '}
          | Nilai Terendah:{' '}
          {adaSiswaDinilai ? formatAngkaId(statistik.nilaiTerendah, 0) : '-'} |
          Rata-rata Rapor:{' '}
          {adaSiswaDinilai ? formatAngkaId(statistik.rataRataKelas, 1) : '-'} |
          Rata-rata Asli:{' '}
          {adaSiswaDinilai
            ? formatAngkaId(statistik.rataRataNilaiAsliKelas, 1)
            : '-'}{' '}
          | Jumlah Siswa: {barisEkspor.length}
        </p>
        <p className="text-slate-700">{catatanMetode}</p>
        {adaBelumLengkap && (
          <p className="italic text-slate-600">
            Catatan (-): Nilai belum lengkap, menunggu ASLM/ASAS.
          </p>
        )}
      </div>

      {/* Blok Tanda Tangan Utuh (Anti-Terpotong Halaman) */}
      <div
        className={`grid grid-cols-2 gap-8 mt-5 break-inside-avoid ${
          mode === 'print' ? 'text-[9.5pt]' : 'text-[11px]'
        }`}
        style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
      >
        <div>
          <p>Mengetahui,</p>
          <p>Kepala Sekolah</p>
          <div className={mode === 'print' ? 'h-16' : 'h-10'} />
          <p className="font-bold">
            {identitas.namaKepalaSekolah.trim() ||
              '........................................'}
          </p>
          <p className="tabular-nums">
            NIP.{' '}
            {identitas.nipKepalaSekolah.trim() || '................................'}
          </p>
        </div>

        <div className="pl-4 sm:pl-12">
          <p>{tempatTgl}</p>
          <p>Guru Mata Pelajaran</p>
          <div className={mode === 'print' ? 'h-16' : 'h-10'} />
          <p className="font-bold">
            {identitas.namaGuru.trim() ||
              '........................................'}
          </p>
          <p className="tabular-nums">
            NIP. {identitas.nipGuru.trim() || '................................'}
          </p>
        </div>
      </div>
    </div>
  );
};
