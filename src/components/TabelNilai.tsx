import React, { useRef } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import {
  DAFTAR_LM,
  DataSiswa,
  HasilSiswa,
  JenisKelamin,
  KunciKolomEditable,
  KunciNilai,
  MetodeNilaiRapor,
  ModePembulatanBulat,
} from '../types/rapor';
import {
  LABEL_PEMBULATAN_BULAT,
  formatAngkaId,
  formatTeksKeterangan,
  normalisasiNilaiPadaBlur,
  parseNilaiInput,
} from '../utils/perhitungan';

interface TabelNilaiProps {
  daftarSiswa: DataSiswa[];
  daftarHasil: HasilSiswa[];
  kkm: number;
  metodePerhitungan: MetodeNilaiRapor;
  pembulatanKonversi: ModePembulatanBulat;
  onUbahPembulatanKonversi: (mode: ModePembulatanBulat) => void;
  anggapKosongNol: boolean;
  onUbahNama: (index: number, nama: string) => void;
  onUbahLP: (index: number, lp: JenisKelamin) => void;
  onUbahNilai: (
    index: number,
    kunci: KunciNilai,
    nilai: string,
    dibatasi?: boolean
  ) => void;
  onTempelData: (
    startRow: number,
    startColIndex: number,
    matriks: string[][]
  ) => void;
  onMintaHapus: (index: number) => void;
}

const KOLOM_EDITABLE: KunciKolomEditable[] = [
  'nama',
  'lp',
  ...DAFTAR_LM,
  'aslm',
  'asas',
];

const SEMUA_NILAI_KEYS: KunciNilai[] = [...DAFTAR_LM, 'aslm', 'asas'];

const PILIHAN_PEMBULATAN: ModePembulatanBulat[] = [
  'terdekat',
  'ke_atas',
  'ke_bawah',
];

export const TabelNilai: React.FC<TabelNilaiProps> = ({
  daftarSiswa,
  daftarHasil,
  kkm,
  metodePerhitungan,
  pembulatanKonversi,
  onUbahPembulatanKonversi,
  anggapKosongNol,
  onUbahNama,
  onUbahLP,
  onUbahNilai,
  onTempelData,
  onMintaHapus,
}) => {
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const fokusSel = (row: number, col: number) => {
    if (row < 0 || row >= daftarSiswa.length) return;
    if (col < 0 || col >= KOLOM_EDITABLE.length) return;
    const el = tableContainerRef.current?.querySelector<HTMLElement>(
      `[data-cell="${row}-${col}"]`
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement) {
        el.select();
      }
    }
  };

  const handleKeyDownSel = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    row: number,
    col: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      fokusSel(e.shiftKey ? row - 1 : row + 1, col);
      return;
    }

    if (e.key === 'Tab') {
      if (
        !e.shiftKey &&
        col === KOLOM_EDITABLE.length - 1 &&
        row < daftarSiswa.length - 1
      ) {
        e.preventDefault();
        fokusSel(row + 1, 0);
      } else if (e.shiftKey && col === 0 && row > 0) {
        e.preventDefault();
        fokusSel(row - 1, KOLOM_EDITABLE.length - 1);
      }
      return;
    }

    if (e.currentTarget instanceof HTMLSelectElement) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        fokusSel(row, col + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        fokusSel(row, col - 1);
      }
      return;
    }

    const input = e.currentTarget;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      fokusSel(row + 1, col);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      fokusSel(row - 1, col);
    } else if (e.key === 'ArrowRight') {
      const selEnd = input.selectionEnd ?? 0;
      const selStart = input.selectionStart ?? 0;
      if (
        input.value.length === 0 ||
        (selEnd === input.value.length && selStart === input.value.length) ||
        (selStart === 0 && selEnd === input.value.length)
      ) {
        e.preventDefault();
        fokusSel(row, col + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      const selStart = input.selectionStart ?? 0;
      const selEnd = input.selectionEnd ?? 0;
      if (
        input.value.length === 0 ||
        (selStart === 0 && selEnd === 0) ||
        (selStart === 0 && selEnd === input.value.length)
      ) {
        e.preventDefault();
        fokusSel(row, col - 1);
      }
    }
  };

  const handlePasteSel = (
    e: React.ClipboardEvent<HTMLInputElement | HTMLSelectElement>,
    row: number,
    col: number
  ) => {
    const teks = e.clipboardData.getData('text/plain');
    if (!teks) return;

    if (teks.includes('\t') || teks.includes('\n') || teks.includes('\r')) {
      e.preventDefault();
      const barisMentah = teks
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n');
      if (
        barisMentah.length > 1 &&
        barisMentah[barisMentah.length - 1] === ''
      ) {
        barisMentah.pop();
      }
      const matriks = barisMentah.map((b) => b.split('\t'));
      onTempelData(row, col, matriks);
    }
  };

  const handleInputNilai = (row: number, kunci: KunciNilai, raw: string) => {
    const disaring = raw.replace(/[^0-9.,-]/g, '');
    onUbahNilai(row, kunci, disaring, false);
  };

  const handleBlurNilai = (row: number, kunci: KunciNilai, raw: string) => {
    if (raw.trim() === '') return;
    const parsed = parseNilaiInput(raw);
    const ternormalisasi = normalisasiNilaiPadaBlur(raw);
    const dibatasi =
      parsed.angka !== null && (parsed.angka < 0 || parsed.angka > 100);
    if (ternormalisasi !== raw) {
      onUbahNilai(row, kunci, ternormalisasi, dibatasi);
    }
  };

  return (
    <div className="space-y-2.5">
      {anggapKosongNol && (
        <div
          role="status"
          className="no-print flex items-center gap-2.5 px-4 py-2.5 bg-[#FEF9C3] border border-[#FACC15] rounded-xl text-amber-950 text-xs sm:text-sm font-medium shadow-xs"
        >
          <AlertTriangle
            className="w-4 h-4 text-amber-700 shrink-0"
            aria-hidden="true"
          />
          <span>
            <strong className="font-bold">Nilai kosong dihitung 0</strong> —
            Komponen ASLM, ASAS, atau seluruh LM yang kosong otomatis dianggap 0
            sebelum konversi.
          </span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden print-card">
        <div
          ref={tableContainerRef}
          className="table-scroll-container overflow-auto max-h-[68vh] relative"
        >
          <table className="w-full border-collapse text-xs text-slate-800 print-table">
            <thead>
              {/* Baris Header Grup */}
              <tr className="h-9">
                <th
                  colSpan={3}
                  className="sticky top-0 left-0 z-30 bg-slate-800 text-white font-bold text-center border-b border-r border-slate-700 px-2 tracking-wide"
                >
                  IDENTITAS
                </th>
                <th
                  colSpan={12}
                  className="sticky top-0 z-20 bg-indigo-700 text-white font-bold text-center border-b border-r border-indigo-600 px-2 tracking-wide print-indigo-header"
                >
                  NILAI ASLI
                </th>
                <th
                  colSpan={12}
                  className="sticky top-0 z-20 bg-amber-200 text-amber-950 font-bold text-center border-b border-r border-amber-300 px-2 tracking-wide print-yellow-header"
                >
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <span>
                      {metodePerhitungan === 'tanpa_konversi'
                        ? 'NILAI KOMPONEN (TANPA KONVERSI)'
                        : 'NILAI KONVERSI (OTOMATIS)'}
                    </span>
                    <div className="no-print inline-flex items-center gap-1.5 font-normal">
                      <label
                        htmlFor="select-pembulatan-konversi"
                        className="text-[11px] font-semibold text-amber-950 whitespace-nowrap"
                      >
                        Pembulatan:
                      </label>
                      <select
                        id="select-pembulatan-konversi"
                        value={pembulatanKonversi}
                        onChange={(e) =>
                          onUbahPembulatanKonversi(
                            e.target.value as ModePembulatanBulat
                          )
                        }
                        className="h-6 px-2 text-[11px] font-semibold bg-white border border-amber-400 rounded text-slate-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      >
                        {PILIHAN_PEMBULATAN.map((m) => (
                          <option key={m} value={m}>
                            {LABEL_PEMBULATAN_BULAT[m]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </th>
                <th
                  colSpan={3}
                  className="sticky top-0 z-20 bg-amber-300 text-amber-950 font-bold text-center border-b border-r border-amber-400 px-2 tracking-wide print-yellow-header print-col-rapor"
                >
                  NILAI RAPOR
                </th>
                <th
                  rowSpan={2}
                  className="no-print sticky top-0 z-20 bg-slate-800 text-white font-bold text-center border-b border-slate-700 px-2 w-[52px] min-w-[52px]"
                >
                  Aksi
                </th>
              </tr>

              {/* Baris Header Sub-kolom */}
              <tr className="h-9">
                <th className="sticky top-9 left-0 z-30 w-[38px] sm:w-[46px] min-w-[38px] sm:min-w-[46px] max-w-[46px] bg-slate-100 text-slate-800 font-bold text-center border-b border-r border-slate-300 px-1 print-col-no">
                  No
                </th>
                <th className="sticky top-9 left-[38px] sm:left-[46px] z-30 w-[140px] sm:w-[220px] min-w-[140px] sm:min-w-[220px] bg-slate-100 text-slate-800 font-bold text-left border-b border-r border-slate-300 px-2.5 print-col-nama">
                  Nama Siswa
                </th>
                <th className="sticky top-9 left-[178px] sm:left-[266px] z-30 w-[44px] sm:w-[54px] min-w-[44px] sm:min-w-[54px] bg-slate-100 text-slate-800 font-bold text-center border-b border-r border-slate-300 px-1 shadow-[2px_0_5px_-2px_rgba(15,23,42,0.08)] print-col-lp">
                  L/P
                </th>

                {/* Sub-kolom Nilai Asli */}
                {DAFTAR_LM.map((_, idx) => (
                  <th
                    key={`h-asli-lm-${idx + 1}`}
                    className="sticky top-9 z-20 w-[54px] min-w-[54px] bg-indigo-50 text-indigo-950 font-semibold text-center border-b border-r border-indigo-200 px-1"
                  >
                    LM {idx + 1}
                  </th>
                ))}
                <th className="sticky top-9 z-20 w-[58px] min-w-[58px] bg-indigo-50 text-indigo-950 font-semibold text-center border-b border-r border-indigo-200 px-1">
                  ASLM
                </th>
                <th className="sticky top-9 z-20 w-[58px] min-w-[58px] bg-indigo-50 text-indigo-950 font-semibold text-center border-b border-r border-indigo-300 px-1">
                  ASAS
                </th>

                {/* Sub-kolom Nilai Konversi */}
                {DAFTAR_LM.map((_, idx) => (
                  <th
                    key={`h-konv-lm-${idx + 1}`}
                    className="sticky top-9 z-20 w-[54px] min-w-[54px] bg-[#FEF9C3] text-amber-950 font-semibold text-center border-b border-r border-amber-300 px-1 print-yellow"
                  >
                    LM {idx + 1}
                  </th>
                ))}
                <th className="sticky top-9 z-20 w-[56px] min-w-[56px] bg-[#FEF9C3] text-amber-950 font-semibold text-center border-b border-r border-amber-300 px-1 print-yellow">
                  ASLM
                </th>
                <th className="sticky top-9 z-20 w-[56px] min-w-[56px] bg-[#FEF9C3] text-amber-950 font-semibold text-center border-b border-r border-amber-400 px-1 print-yellow">
                  ASAS
                </th>

                {/* Sub-kolom Nilai Rapor (3 kolom) */}
                <th className="sticky top-9 z-20 w-[84px] min-w-[84px] bg-[#FEF9C3] text-amber-950 font-bold text-center border-b border-r border-amber-400 px-1.5 print-yellow">
                  Nilai Asli Total
                </th>
                <th className="sticky top-9 z-20 w-[108px] min-w-[108px] bg-[#FEF08A] text-amber-950 font-bold text-center border-b border-r border-amber-400 px-1.5 print-yellow print-col-rapor">
                  Nilai Rapor
                </th>
                <th className="sticky top-9 z-20 w-[120px] min-w-[120px] bg-[#FEF9C3] text-amber-950 font-bold text-center border-b border-r border-amber-400 px-1.5 print-yellow">
                  Keterangan
                </th>
              </tr>
            </thead>

            <tbody>
              {daftarSiswa.map((siswa, rowIdx) => {
                const hasil = daftarHasil[rowIdx];

                const ketStatus = hasil?.statusKeterangan ?? 'kosong';
                const ketClass =
                  ketStatus === 'perlu_remedial'
                    ? 'bg-rose-100 text-rose-800 font-semibold'
                    : ketStatus === 'tuntas'
                    ? 'bg-emerald-100 text-emerald-800 font-semibold'
                    : ketStatus === 'belum_lengkap'
                    ? 'bg-slate-100 text-slate-600 font-medium'
                    : 'bg-[#FEF9C3] text-amber-800/60 font-medium';

                return (
                  <tr
                    key={siswa.id}
                    className="group h-9 hover:bg-slate-50/80 transition-colors"
                  >
                    {/* No (sticky left) */}
                    <td className="sticky left-0 z-10 w-[38px] sm:w-[46px] min-w-[38px] sm:min-w-[46px] max-w-[46px] bg-white group-hover:bg-slate-50 text-center font-medium text-slate-600 tabular-nums border-b border-r border-slate-200 px-1 select-none print-col-no">
                      {rowIdx + 1}
                    </td>

                    {/* Nama (sticky left) */}
                    <td className="sticky left-[38px] sm:left-[46px] z-10 w-[140px] sm:w-[220px] min-w-[140px] sm:min-w-[220px] bg-white group-hover:bg-slate-50 border-b border-r border-slate-200 p-0 print-col-nama">
                      <input
                        type="text"
                        value={siswa.nama}
                        placeholder={`Siswa ${rowIdx + 1}`}
                        aria-label={`Nama siswa baris ${rowIdx + 1}`}
                        data-cell={`${rowIdx}-0`}
                        onChange={(e) => onUbahNama(rowIdx, e.target.value)}
                        onKeyDown={(e) => handleKeyDownSel(e, rowIdx, 0)}
                        onPaste={(e) => handlePasteSel(e, rowIdx, 0)}
                        className="w-full h-9 px-2 sm:px-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-300 bg-transparent focus:outline-none focus:bg-indigo-50/60 focus:ring-2 focus:ring-inset focus:ring-indigo-600"
                      />
                    </td>

                    {/* L/P (sticky left) */}
                    <td className="sticky left-[178px] sm:left-[266px] z-10 w-[44px] sm:w-[54px] min-w-[44px] sm:min-w-[54px] bg-white group-hover:bg-slate-50 border-b border-r border-slate-200 p-0 shadow-[2px_0_5px_-2px_rgba(15,23,42,0.08)] print-col-lp">
                      <select
                        value={siswa.lp}
                        aria-label={`Jenis kelamin siswa baris ${rowIdx + 1}`}
                        data-cell={`${rowIdx}-1`}
                        onChange={(e) =>
                          onUbahLP(rowIdx, e.target.value as JenisKelamin)
                        }
                        onKeyDown={(e) => handleKeyDownSel(e, rowIdx, 1)}
                        onPaste={(e) => handlePasteSel(e, rowIdx, 1)}
                        className="w-full h-9 px-1 text-center text-xs font-medium text-slate-800 bg-transparent cursor-pointer focus:outline-none focus:bg-indigo-50/60 focus:ring-2 focus:ring-inset focus:ring-indigo-600"
                      >
                        <option value="">-</option>
                        <option value="L">L</option>
                        <option value="P">P</option>
                      </select>
                    </td>

                    {/* Nilai Asli (12 kolom putih editable) */}
                    {SEMUA_NILAI_KEYS.map((kunci, idxKunci) => {
                      const colIdx = 2 + idxKunci;
                      const rawVal = siswa.nilai[kunci] ?? '';
                      const parsed = parseNilaiInput(rawVal);
                      const tidakValid = !parsed.valid;
                      const isLastAsli = kunci === 'asas';

                      return (
                        <td
                          key={`${siswa.id}-asli-${kunci}`}
                          className={`p-0 border-b ${
                            isLastAsli
                              ? 'border-r border-indigo-300'
                              : 'border-r border-slate-200'
                          } ${
                            tidakValid
                              ? 'bg-red-50'
                              : 'bg-white group-hover:bg-slate-50/70'
                          }`}
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            value={rawVal}
                            aria-label={`${kunci.toUpperCase()} asli baris ${rowIdx + 1}`}
                            title={
                              tidakValid
                                ? 'Nilai harus angka 0 sampai 100'
                                : undefined
                            }
                            data-cell={`${rowIdx}-${colIdx}`}
                            onChange={(e) =>
                              handleInputNilai(rowIdx, kunci, e.target.value)
                            }
                            onBlur={(e) =>
                              handleBlurNilai(rowIdx, kunci, e.target.value)
                            }
                            onKeyDown={(e) =>
                              handleKeyDownSel(e, rowIdx, colIdx)
                            }
                            onPaste={(e) => handlePasteSel(e, rowIdx, colIdx)}
                            className={`w-full h-9 px-1 text-center text-xs tabular-nums bg-transparent focus:outline-none ${
                              tidakValid
                                ? 'text-red-700 font-semibold ring-2 ring-inset ring-red-500'
                                : 'text-slate-900 focus:bg-indigo-50/60 focus:ring-2 focus:ring-inset focus:ring-indigo-600'
                            }`}
                          />
                        </td>
                      );
                    })}

                    {/* Nilai Konversi (12 kolom kuning read-only, bilangan bulat) */}
                    {SEMUA_NILAI_KEYS.map((kunci, idxKunci) => {
                      const kVal = hasil?.konversi[kunci] ?? null;
                      const teks =
                        !hasil?.memilikiData || kVal === null
                          ? '-'
                          : formatAngkaId(kVal, 0);
                      const isLastKonv = idxKunci === SEMUA_NILAI_KEYS.length - 1;

                      return (
                        <td
                          key={`${siswa.id}-konv-${kunci}`}
                          tabIndex={-1}
                          title="Terisi otomatis"
                          className={`bg-[#FEF9C3] text-center text-xs tabular-nums font-medium border-b ${
                            isLastKonv
                              ? 'border-r border-amber-400'
                              : 'border-r border-amber-200/90'
                          } px-1 select-none cursor-not-allowed print-yellow ${
                            teks === '-'
                              ? 'text-amber-700/60'
                              : 'text-amber-950'
                          }`}
                        >
                          {teks}
                        </td>
                      );
                    })}

                    {/* Kolom 1 Grup Rapor: Nilai Asli Total (1 desimal) */}
                    <td
                      tabIndex={-1}
                      title="Terisi otomatis · Nilai Asli Total"
                      className="bg-[#FEF9C3] text-center text-xs tabular-nums font-semibold border-b border-r border-amber-300 px-1.5 select-none cursor-not-allowed text-amber-950 print-yellow"
                    >
                      {hasil?.nilaiAsliTotal !== null &&
                      hasil?.nilaiAsliTotal !== undefined ? (
                        formatAngkaId(hasil.nilaiAsliTotal, 1)
                      ) : (
                        <span className="text-amber-700/60 font-medium">-</span>
                      )}
                    </td>

                    {/* Kolom 2 Grup Rapor: Nilai Rapor (bulat langkah akhir atau badge Belum lengkap) */}
                    <td
                      tabIndex={-1}
                      title={
                        hasil?.belumLengkap
                          ? 'Terisi otomatis · Nilai belum lengkap'
                          : hasil?.diBawahKKM
                          ? `Terisi otomatis · Nilai Rapor di bawah KKM (${kkm})`
                          : 'Terisi otomatis'
                      }
                      className={`text-center text-xs tabular-nums font-bold border-b border-r border-amber-400 px-1.5 select-none cursor-not-allowed print-col-rapor ${
                        hasil?.diBawahKKM
                          ? 'bg-rose-100 text-rose-700 print-kkm-alert'
                          : 'bg-[#FEF08A] text-slate-900 print-yellow'
                      }`}
                    >
                      {hasil?.belumLengkap ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold whitespace-nowrap">
                          Belum lengkap
                        </span>
                      ) : hasil?.nilaiRapor !== null &&
                        hasil?.nilaiRapor !== undefined ? (
                        <span className="inline-flex items-center justify-center gap-1">
                          <span>{formatAngkaId(hasil.nilaiRapor, 0)}</span>
                          {hasil.diBawahKKM && (
                            <AlertTriangle
                              className="w-3 h-3 shrink-0 text-rose-600 no-print"
                              aria-label="Di bawah KKM"
                            />
                          )}
                        </span>
                      ) : (
                        <span className="text-amber-800/60 font-medium">-</span>
                      )}
                    </td>

                    {/* Kolom 3 Grup Rapor: Keterangan */}
                    <td
                      tabIndex={-1}
                      title="Terisi otomatis · Berdasarkan Nilai Asli Total terhadap KKM"
                      className={`text-center text-xs border-b border-r border-amber-400 px-1.5 select-none cursor-not-allowed whitespace-nowrap ${ketClass}`}
                    >
                      {formatTeksKeterangan(ketStatus)}
                    </td>

                    {/* Tombol Hapus Siswa */}
                    <td className="no-print bg-white group-hover:bg-slate-50 border-b border-slate-200 text-center px-1">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => onMintaHapus(rowIdx)}
                        title={`Hapus baris ${rowIdx + 1}`}
                        aria-label={`Hapus siswa baris ${rowIdx + 1}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
