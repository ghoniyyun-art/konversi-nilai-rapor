import { unzipSync, zipSync } from 'fflate';
import { jsPDF } from 'jspdf';
import autoTable, { CellInput, RowInput } from 'jspdf-autotable';
import XLSX from 'xlsx-js-style';
import {
  DAFTAR_LM,
  DataSiswa,
  HasilSiswa,
  IdentitasRaporData,
  MetodeNilaiRapor,
  ModePembulatanBulat,
  OpsiEksporDokumen,
  PengaturanKonversiData,
  PengaturanPersentaseData,
} from '../types/rapor';
import {
  LABEL_METODE_RAPOR,
  LABEL_PEMBULATAN_BULAT,
  apakahBarisSiswaKosong,
  buatNamaFileEkspor,
  formatAngkaId,
  formatCatatanMetodeEkspor,
  formatTeksKeterangan,
  hitungPredikat,
  hitungRingkasanStatistik,
  parseNilaiInput,
} from './perhitungan';

type CellStyle = Record<string, unknown>;
type StyledCell = XLSX.CellObject & { s?: CellStyle };

interface BarisEkspor {
  nomor: number;
  siswa: DataSiswa;
  hasil: HasilSiswa;
}

function siapkanDataEkspor(
  daftarSiswa: DataSiswa[],
  daftarHasil: HasilSiswa[]
): BarisEkspor[] {
  const hasil: BarisEkspor[] = [];
  daftarSiswa.forEach((siswa, idx) => {
    if (!apakahBarisSiswaKosong(siswa)) {
      hasil.push({
        nomor: hasil.length + 1,
        siswa,
        hasil: daftarHasil[idx],
      });
    }
  });
  return hasil;
}

function formatTempatTanggal(identitas: IdentitasRaporData): string {
  const tempat = identitas.tempatTtd.trim();
  const tanggal = identitas.tanggalTtd.trim();
  if (tempat && tanggal) return `${tempat}, ${tanggal}`;
  if (tempat) return tempat;
  if (tanggal) return tanggal;
  return '........................, ....................';
}

const BORDER_HITAM_TIPIS = {
  top: { style: 'thin', color: { rgb: '1E293B' } },
  bottom: { style: 'thin', color: { rgb: '1E293B' } },
  left: { style: 'thin', color: { rgb: '1E293B' } },
  right: { style: 'thin', color: { rgb: '1E293B' } },
};

function terapkanGayaSel(
  ws: XLSX.WorkSheet,
  r: number,
  c: number,
  style: CellStyle,
  numFmt?: string
) {
  const ref = XLSX.utils.encode_cell({ r, c });
  if (!ws[ref]) {
    ws[ref] = { v: '', t: 's' };
  }
  const cell = ws[ref] as StyledCell;
  cell.s = style;
  if (numFmt && cell.t === 'n') {
    cell.z = numFmt;
  }
}

function terapkanGayaRentang(
  ws: XLSX.WorkSheet,
  rMulai: number,
  cMulai: number,
  rAkhir: number,
  cAkhir: number,
  style: CellStyle,
  numFmt?: string
) {
  for (let r = rMulai; r <= rAkhir; r++) {
    for (let c = cMulai; c <= cAkhir; c++) {
      terapkanGayaSel(ws, r, c, style, numFmt);
    }
  }
}

function setSelFormula(
  ws: XLSX.WorkSheet,
  r: number,
  c: number,
  formula: string,
  cachedValue: number | string,
  numFmt?: string
) {
  const ref = XLSX.utils.encode_cell({ r, c });
  const cell: StyledCell = {
    t: typeof cachedValue === 'number' ? 'n' : 's',
    v: cachedValue,
    f: formula,
  };
  if (numFmt && typeof cachedValue === 'number') {
    cell.z = numFmt;
  }
  ws[ref] = cell;
}

function bungkusPembulatanExcel(
  expr: string,
  pembulatan: ModePembulatanBulat
): string {
  if (pembulatan === 'ke_atas') {
    return `ROUNDUP(ROUND(${expr},9),0)`;
  }
  if (pembulatan === 'ke_bawah') {
    return `ROUNDDOWN(ROUND(${expr},9),0)`;
  }
  return `ROUND(${expr},0)`;
}

function buatFormulaKonversiExcel(
  colAsli: string,
  excelRow: number,
  excelFirstRow: number,
  excelLastRow: number,
  metode: MetodeNilaiRapor,
  pembulatan: ModePembulatanBulat,
  isiNolJikaKosong: boolean
): string {
  const valExpr = isiNolJikaKosong
    ? `IF(${colAsli}${excelRow}="",0,${colAsli}${excelRow})`
    : `${colAsli}${excelRow}`;
  const colRange = `$${colAsli}$${excelFirstRow}:$${colAsli}$${excelLastRow}`;
  const minExpr = isiNolJikaKosong
    ? `IF(COUNTBLANK(${colRange})>0,0,MIN(${colRange}))`
    : `MIN(${colRange})`;
  const maxExpr = `MAX(${colRange})`;

  // Pengaturan!$B$10 = Nilai Tertinggi, $B$11 = KKM
  const rawPropExpr = `Pengaturan!$B$11+((${valExpr}-${minExpr})/(${maxExpr}-${minExpr}))*(Pengaturan!$B$10-Pengaturan!$B$11)`;
  const propBulatExpr = `IF(${maxExpr}=${minExpr},Pengaturan!$B$11,${bungkusPembulatanExcel(
    rawPropExpr,
    pembulatan
  )})`;

  let exprBulat: string;
  if (metode === 'tanpa_konversi') {
    exprBulat = bungkusPembulatanExcel(valExpr, pembulatan);
  } else if (metode === 'konversi_di_bawah_kkm') {
    exprBulat = `IF(${valExpr}>=Pengaturan!$B$11,${bungkusPembulatanExcel(
      valExpr,
      pembulatan
    )},${propBulatExpr})`;
  } else {
    exprBulat = propBulatExpr;
  }

  if (isiNolJikaKosong) {
    return exprBulat;
  }
  return `IF(${colAsli}${excelRow}="","-",${exprBulat})`;
}

function unduhBlob(blob: Blob, namaFile: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Menyisipkan freeze panes & page setup (ukuran kertas + orientasi) ke sheet1.xml di dalam file .xlsx
 */
function tambahFreezeDanPageSetup(
  rawBuffer: Uint8Array,
  freezeRowCount: number,
  orientasi: 'portrait' | 'landscape',
  ukuranKertas: 'A4' | 'F4'
): Uint8Array {
  try {
    const files = unzipSync(rawBuffer);
    const xmlBytes = files['xl/worksheets/sheet1.xml'];
    if (!xmlBytes) return rawBuffer;

    let xml = new TextDecoder().decode(xmlBytes);
    const topLeftCell = `A${freezeRowCount + 1}`;
    const paneXml = `<pane ySplit="${freezeRowCount}" topLeftCell="${topLeftCell}" activePane="bottomLeft" state="frozen"/>`;

    if (xml.includes('<sheetView workbookViewId="0"/>')) {
      xml = xml.replace(
        '<sheetView workbookViewId="0"/>',
        `<sheetView workbookViewId="0">${paneXml}</sheetView>`
      );
    } else if (xml.includes('<sheetView workbookViewId="0">')) {
      xml = xml.replace(
        '<sheetView workbookViewId="0">',
        `<sheetView workbookViewId="0">${paneXml}`
      );
    }

    // paperSize 9 = A4, 14 = Folio (8.5 x 13 in / F4)
    const paperSize = ukuranKertas === 'A4' ? '9' : '14';
    const pageSetupTag = `<pageSetup paperSize="${paperSize}" orientation="${orientasi}" fitToWidth="1" fitToHeight="0"/>`;
    if (xml.includes('<pageSetup')) {
      xml = xml.replace(/<pageSetup[^>]*\/>/, pageSetupTag);
    } else {
      xml = xml.replace('</worksheet>', `${pageSetupTag}</worksheet>`);
    }

    files['xl/worksheets/sheet1.xml'] = new TextEncoder().encode(xml);
    return zipSync(files);
  } catch {
    return rawBuffer;
  }
}

export function eksporDokumenExcel(
  daftarSiswa: DataSiswa[],
  daftarHasil: HasilSiswa[],
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData,
  identitas: IdentitasRaporData,
  opsi: OpsiEksporDokumen
): string {
  const barisEkspor = siapkanDataEkspor(daftarSiswa, daftarHasil);
  const statistik = hitungRingkasanStatistik(
    barisEkspor.map((b) => b.hasil),
    barisEkspor.map((b) => b.siswa)
  );
  const adaSiswaDinilai = statistik.jumlahSiswaDinilai > 0;
  const adaBelumLengkap = statistik.jumlahBelumLengkap > 0;
  const tampilPredikat = opsi.predikat.tampilkanPredikat;
  const isRingkas = opsi.formatIsi === 'ringkas';
  const tampilAsliDanKet = !isRingkas || opsi.sertakanAsliDanKeterangan;
  const metode = konversiCfg.metodePerhitungan;
  const pembulatan = konversiCfg.pembulatanKonversi ?? 'terdekat';
  const anggapKosongNol = Boolean(konversiCfg.anggapKosongNol);
  const totalPersen = persentase.lm + persentase.aslm + persentase.asas;

  // === SHEET 2: PENGATURAN ===
  const fmtPct = (v: number) => (Number.isInteger(v) ? '0%' : '0.0%');
  const aoaPengaturan: (string | number | null)[][] = [
    ['PENGATURAN KONVERSI & PREDIKAT NILAI RAPOR'],
    [],
    ['PERSENTASE NILAI RAPOR', 'Nilai'],
    ['Sumatif Lingkup Materi (LM)', persentase.lm / 100], // row 4 -> B4
    ['Sumatif Lingkup Materi / ASLM / UTS', persentase.aslm / 100], // row 5 -> B5
    ['Sumatif Akhir Semester / ASAS / UAS', persentase.asas / 100], // row 6 -> B6
    ['Total Persentase', totalPersen / 100], // row 7 -> B7
    [],
    ['RENTANG & METODE NILAI KONVERSI', 'Nilai'],
    ['Nilai Tertinggi', konversiCfg.nilaiTertinggi], // row 10 -> B10
    ['KKM', konversiCfg.kkm], // row 11 -> B11
    ['Metode Nilai Rapor', LABEL_METODE_RAPOR[metode]], // row 12 -> B12
    ['Pembulatan Nilai Konversi', LABEL_PEMBULATAN_BULAT[pembulatan]], // row 13 -> B13
    ['Anggap nilai kosong = 0', anggapKosongNol ? 'Ya' : 'Tidak'], // row 14 -> B14
    [],
    ['BATAS PREDIKAT NILAI RAPOR', 'Batas Minimum'],
    ['Predikat A (Sangat Baik)', opsi.predikat.batasA], // row 17 -> B17
    ['Predikat B (Baik)', opsi.predikat.batasB], // row 18 -> B18
    ['Predikat C (Cukup / KKM)', konversiCfg.kkm], // row 19 -> B19
    ['Predikat D (Perlu Bimbingan)', `< ${konversiCfg.kkm}`],
  ];

  const wsPengaturan = XLSX.utils.aoa_to_sheet(aoaPengaturan);
  (wsPengaturan['B4'] as StyledCell).z = fmtPct(persentase.lm);
  (wsPengaturan['B5'] as StyledCell).z = fmtPct(persentase.aslm);
  (wsPengaturan['B6'] as StyledCell).z = fmtPct(persentase.asas);
  setSelFormula(wsPengaturan, 6, 1, 'SUM(B4:B6)', totalPersen / 100, fmtPct(totalPersen));
  setSelFormula(wsPengaturan, 18, 1, 'B11', konversiCfg.kkm);

  wsPengaturan['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
  terapkanGayaRentang(wsPengaturan, 0, 0, 0, 1, {
    fill: { patternType: 'solid', fgColor: { rgb: '3730A3' } },
    font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  });

  [2, 8, 15].forEach((r) => {
    terapkanGayaRentang(wsPengaturan, r, 0, r, 1, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FEF08A' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
      border: BORDER_HITAM_TIPIS,
    });
  });

  [3, 4, 5, 6, 9, 10, 11, 12, 13, 16, 17, 18, 19].forEach((r) => {
    terapkanGayaSel(wsPengaturan, r, 0, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: r === 6, color: { rgb: '0F172A' } },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaSel(wsPengaturan, r, 1, {
      fill: {
        patternType: 'solid',
        fgColor: { rgb: r <= 13 ? 'FEF9C3' : 'F8FAFC' },
      },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
  });

  wsPengaturan['!cols'] = [{ wch: 36 }, { wch: 28 }];
  wsPengaturan['!rows'] = aoaPengaturan.map((_, idx) => ({
    hpt: idx === 0 ? 24 : 20,
  }));

  // === SHEET 1: DAFTAR NILAI / REKAP LENGKAP ===
  const ringkasKolomBase = tampilAsliDanKet ? 6 : 4;
  const totalKolom = isRingkas
    ? ringkasKolomBase + (tampilPredikat ? 1 : 0)
    : 30 + (tampilPredikat ? 1 : 0);
  const colAkhir = totalKolom - 1;

  const colAsliTotalIdx = isRingkas
    ? tampilAsliDanKet
      ? 3
      : -1
    : 27;
  const colRaporIdx = isRingkas ? (tampilAsliDanKet ? 4 : 3) : 28;
  const colKetIdx = isRingkas ? (tampilAsliDanKet ? 5 : -1) : 29;
  const colPredIdx = tampilPredikat ? colAkhir : -1;

  const judul = isRingkas
    ? 'DAFTAR NILAI RAPOR'
    : 'REKAPITULASI KONVERSI NILAI RAPOR';

  const aoa: (string | number | null)[][] = [];
  // Row 0: Judul
  aoa.push([judul]);
  // Row 1: Spasi
  aoa.push([]);

  // Rows 2..6: Blok Identitas 2 kolom label & isi (tanpa garis)
  const barisIdentitas: [string, string][] = [
    ['Nama Sekolah', identitas.namaSekolah.trim() || '-'],
    ['Mata Pelajaran', identitas.mataPelajaran.trim() || '-'],
    ['Kelas', identitas.kelas.trim() || '-'],
    ['Semester', identitas.semester],
    ['Tahun Pelajaran', identitas.tahunPelajaran.trim() || '-'],
  ];

  barisIdentitas.forEach(([label, isi]) => {
    const row = Array(totalKolom).fill(null);
    row[0] = label;
    row[isRingkas ? 1 : 2] = `: ${isi}`;
    aoa.push(row);
  });

  // Row 7: Spasi
  aoa.push([]);

  const catatanMetode = formatCatatanMetodeEkspor(persentase, konversiCfg);
  // Untuk Lengkap: Baris 8 keterangan metode & bobot, lalu spasi baris 9
  if (!isRingkas) {
    aoa.push([catatanMetode]);
    aoa.push([]);
  }

  const rowHeaderStart = aoa.length;
  const keysNilai = [...DAFTAR_LM, 'aslm', 'asas'] as const;
  const labelNilai = [
    ...DAFTAR_LM.map((_, i) => `LM ${i + 1}`),
    'ASLM',
    'ASAS',
  ];

  if (isRingkas) {
    const hdr = tampilAsliDanKet
      ? ['No', 'Nama Siswa', 'L/P', 'Nilai Asli Total', 'Nilai Rapor', 'Keterangan']
      : ['No', 'Nama Siswa', 'L/P', 'Nilai Rapor'];
    if (tampilPredikat) hdr.push('Predikat');
    aoa.push(hdr);
  } else {
    const hdrGrup: (string | null)[] = [
      'IDENTITAS',
      null,
      null,
      'NILAI ASLI',
      ...Array(11).fill(null),
      'NILAI KONVERSI',
      ...Array(11).fill(null),
      'NILAI RAPOR',
      null,
      null,
    ];
    if (tampilPredikat) hdrGrup.push('PREDIKAT');
    aoa.push(hdrGrup);

    const hdrSub = [
      'No',
      'Nama Siswa',
      'L/P',
      ...labelNilai,
      ...labelNilai,
      'Nilai Asli Total',
      'Nilai Rapor',
      'Keterangan',
    ];
    if (tampilPredikat) hdrSub.push('Predikat');
    aoa.push(hdrSub);
  }

  const rowDataStart = aoa.length;

  barisEkspor.forEach((item) => {
    const { nomor, siswa, hasil } = item;
    const belumLengkap = hasil?.belumLengkap ?? false;
    const raporVal: number | string =
      !belumLengkap &&
      hasil?.nilaiRapor !== null &&
      hasil?.nilaiRapor !== undefined
        ? hasil.nilaiRapor
        : '-';
    const asliTotalVal: number | string =
      !belumLengkap &&
      hasil?.nilaiAsliTotal !== null &&
      hasil?.nilaiAsliTotal !== undefined
        ? Number((Math.round((hasil.nilaiAsliTotal + 1e-9) * 10) / 10).toFixed(1))
        : '-';
    const ketVal = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');
    const predikatVal = hitungPredikat(
      belumLengkap ? null : hasil?.nilaiRapor ?? null,
      konversiCfg.kkm,
      opsi.predikat
    );

    if (isRingkas) {
      const rData: (string | number | null)[] = tampilAsliDanKet
        ? [nomor, siswa.nama || '-', siswa.lp || '-', asliTotalVal, raporVal, ketVal]
        : [nomor, siswa.nama || '-', siswa.lp || '-', raporVal];
      if (tampilPredikat) rData.push(predikatVal);
      aoa.push(rData);
    } else {
      const nilaiAsliSel = keysNilai.map((k) => {
        const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
        if (parsed.kosong || parsed.angka === null) return null;
        return parsed.angka;
      });
      const nilaiKonversiSel = keysNilai.map((k) => {
        const kVal = hasil?.konversi[k] ?? null;
        return kVal === null ? '-' : kVal;
      });
      const rData: (string | number | null)[] = [
        nomor,
        siswa.nama || '-',
        siswa.lp || '-',
        ...nilaiAsliSel,
        ...nilaiKonversiSel,
        asliTotalVal,
        raporVal,
        ketVal,
      ];
      if (tampilPredikat) rData.push(predikatVal);
      aoa.push(rData);
    }
  });

  const rowDataEnd = rowDataStart + barisEkspor.length - 1;

  // Baris Ringkasan 1 baris + Catatan Metode di bawah tabel
  const rowSummary = aoa.length + 1;
  aoa.push([]); // spasi 1 baris
  const summaryText = `Nilai Tertinggi: ${
    adaSiswaDinilai ? formatAngkaId(statistik.nilaiTertinggi, 0) : '-'
  } | Nilai Terendah: ${
    adaSiswaDinilai ? formatAngkaId(statistik.nilaiTerendah, 0) : '-'
  } | Rata-rata Rapor: ${
    adaSiswaDinilai ? formatAngkaId(statistik.rataRataKelas, 1) : '-'
  } | Rata-rata Asli: ${
    adaSiswaDinilai ? formatAngkaId(statistik.rataRataNilaiAsliKelas, 1) : '-'
  } | Jumlah Siswa: ${barisEkspor.length}`;
  aoa.push([summaryText]);

  const rowMetodeBawah = aoa.length;
  aoa.push([catatanMetode]);

  let rowFootnote = -1;
  if (adaBelumLengkap) {
    rowFootnote = aoa.length;
    aoa.push(['Catatan (-): Nilai belum lengkap, menunggu ASLM/ASAS.']);
  }

  // Spasi + Blok Tanda Tangan 2 kolom
  aoa.push([]);
  const rowTtdStart = aoa.length;
  const colTtdKanan = isRingkas ? (tampilAsliDanKet ? 4 : 3) : 21;

  const ttdRow0 = Array(totalKolom).fill(null);
  ttdRow0[0] = 'Mengetahui,';
  ttdRow0[colTtdKanan] = formatTempatTanggal(identitas);
  aoa.push(ttdRow0);

  const ttdRow1 = Array(totalKolom).fill(null);
  ttdRow1[0] = 'Kepala Sekolah';
  ttdRow1[colTtdKanan] = 'Guru Mata Pelajaran';
  aoa.push(ttdRow1);

  aoa.push([]);
  aoa.push([]);
  aoa.push([]);

  const ttdRowNama = Array(totalKolom).fill(null);
  ttdRowNama[0] =
    identitas.namaKepalaSekolah.trim() ||
    '........................................';
  ttdRowNama[colTtdKanan] =
    identitas.namaGuru.trim() || '........................................';
  aoa.push(ttdRowNama);

  const ttdRowNip = Array(totalKolom).fill(null);
  ttdRowNip[0] = `NIP. ${
    identitas.nipKepalaSekolah.trim() || '................................'
  }`;
  ttdRowNip[colTtdKanan] = `NIP. ${
    identitas.nipGuru.trim() || '................................'
  }`;
  aoa.push(ttdRowNip);

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // === RUMUS LIVE DI SHEET 1 ===
  const colRaporLetter = XLSX.utils.encode_col(colRaporIdx);
  const colAsliTotalLetter =
    colAsliTotalIdx >= 0 ? XLSX.utils.encode_col(colAsliTotalIdx) : '';
  const excelFirstDataRow = rowDataStart + 1;
  const excelLastDataRow = Math.max(excelFirstDataRow, rowDataEnd + 1);

  if (barisEkspor.length > 0) {
    barisEkspor.forEach((item, idx) => {
      const r = rowDataStart + idx;
      const excelRow = r + 1;
      const { hasil } = item;
      const belumLengkap = hasil?.belumLengkap ?? false;

      if (!isRingkas) {
        // Rumus Nilai Konversi (P..AA) bilangan bulat tanpa desimal ('0')
        for (let i = 0; i < 12; i++) {
          const colAsli = XLSX.utils.encode_col(3 + i);
          const k = keysNilai[i];
          const kVal = hasil?.konversi[k] ?? null;
          const cached = kVal === null ? '-' : kVal;
          const isiNolJikaKosong = anggapKosongNol && i >= 10;
          const formulaKonv = buatFormulaKonversiExcel(
            colAsli,
            excelRow,
            excelFirstDataRow,
            excelLastDataRow,
            metode,
            pembulatan,
            isiNolJikaKosong
          );
          setSelFormula(ws, r, 15 + i, formulaKonv, cached, '0');
        }

        // Kolom AB (27): Nilai Asli Total (1 desimal)
        const cachedAsliTotal =
          !belumLengkap &&
          hasil?.nilaiAsliTotal !== null &&
          hasil?.nilaiAsliTotal !== undefined
            ? hasil.nilaiAsliTotal
            : '-';
        const formulaAsliTotal = anggapKosongNol
          ? `IF(AND(COUNT(D${excelRow}:O${excelRow})=0,B${excelRow}=""),"-",(IF(COUNT(D${excelRow}:M${excelRow})>0,AVERAGE(D${excelRow}:M${excelRow}),0)*Pengaturan!$B$4)+(IF(N${excelRow}="",0,N${excelRow})*Pengaturan!$B$5)+(IF(O${excelRow}="",0,O${excelRow})*Pengaturan!$B$6))`
          : `IF(OR(COUNT(D${excelRow}:M${excelRow})=0,N${excelRow}="",O${excelRow}=""),"-",(AVERAGE(D${excelRow}:M${excelRow})*Pengaturan!$B$4)+(N${excelRow}*Pengaturan!$B$5)+(O${excelRow}*Pengaturan!$B$6))`;
        setSelFormula(ws, r, 27, formulaAsliTotal, cachedAsliTotal, '0.0');

        // Kolom AC (28): Nilai Rapor (dibulatkan ke bilangan bulat sesuai mode)
        const cachedRapor =
          !belumLengkap &&
          hasil?.nilaiRapor !== null &&
          hasil?.nilaiRapor !== undefined
            ? hasil.nilaiRapor
            : '-';
        const konvNolExpr =
          metode === 'tanpa_konversi' ? '0' : 'Pengaturan!$B$11';
        const raporRataExpr = anggapKosongNol
          ? `(IF(COUNT(P${excelRow}:Y${excelRow})>0,AVERAGE(P${excelRow}:Y${excelRow}),${konvNolExpr})*Pengaturan!$B$4)+(Z${excelRow}*Pengaturan!$B$5)+(AA${excelRow}*Pengaturan!$B$6)`
          : `(AVERAGE(P${excelRow}:Y${excelRow})*Pengaturan!$B$4)+(Z${excelRow}*Pengaturan!$B$5)+(AA${excelRow}*Pengaturan!$B$6)`;
        const raporBulatExpr = bungkusPembulatanExcel(raporRataExpr, pembulatan);
        const formulaRapor = anggapKosongNol
          ? `IF(AND(COUNT(D${excelRow}:O${excelRow})=0,B${excelRow}=""),"-",${raporBulatExpr})`
          : `IF(OR(COUNT(D${excelRow}:M${excelRow})=0,N${excelRow}="",O${excelRow}=""),"-",${raporBulatExpr})`;
        setSelFormula(ws, r, 28, formulaRapor, cachedRapor, '0');

        // Kolom AD (29): Keterangan berdasarkan Nilai Asli Total vs KKM
        const ketCached = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');
        const formulaKet = `IF(AB${excelRow}="-","Belum lengkap",IF(AB${excelRow}<Pengaturan!$B$11,"Perlu Remedial","Tuntas"))`;
        setSelFormula(ws, r, 29, formulaKet, ketCached);
      }

      if (tampilPredikat && colPredIdx >= 0) {
        const predCached = hitungPredikat(
          belumLengkap ? null : hasil?.nilaiRapor ?? null,
          konversiCfg.kkm,
          opsi.predikat
        );
        const refRapor = `${colRaporLetter}${excelRow}`;
        const formulaPred = `IF(${refRapor}="-","-",IF(${refRapor}>=Pengaturan!$B$17,"A",IF(${refRapor}>=Pengaturan!$B$18,"B",IF(${refRapor}>=Pengaturan!$B$11,"C","D"))))`;
        setSelFormula(ws, r, colPredIdx, formulaPred, predCached);
      }
    });

    // Rumus Ringkasan di bawah tabel
    const rangeRapor = `${colRaporLetter}${excelFirstDataRow}:${colRaporLetter}${excelLastDataRow}`;
    if (colAsliTotalLetter) {
      const rangeAsli = `${colAsliTotalLetter}${excelFirstDataRow}:${colAsliTotalLetter}${excelLastDataRow}`;
      const formulaSummary = `"Nilai Tertinggi: "&IF(COUNT(${rangeRapor})=0,"-",MAX(${rangeRapor}))&" | Nilai Terendah: "&IF(COUNT(${rangeRapor})=0,"-",MIN(${rangeRapor}))&" | Rata-rata Rapor: "&IF(COUNT(${rangeRapor})=0,"-",ROUND(AVERAGE(${rangeRapor}),1))&" | Rata-rata Asli: "&IF(COUNT(${rangeAsli})=0,"-",ROUND(AVERAGE(${rangeAsli}),1))&" | Jumlah Siswa: "&${barisEkspor.length}`;
      setSelFormula(ws, rowSummary, 0, formulaSummary, summaryText);
    } else {
      const avgAsliTxt = adaSiswaDinilai
        ? formatAngkaId(statistik.rataRataNilaiAsliKelas, 1)
        : '-';
      const formulaSummary = `"Nilai Tertinggi: "&IF(COUNT(${rangeRapor})=0,"-",MAX(${rangeRapor}))&" | Nilai Terendah: "&IF(COUNT(${rangeRapor})=0,"-",MIN(${rangeRapor}))&" | Rata-rata Rapor: "&IF(COUNT(${rangeRapor})=0,"-",ROUND(AVERAGE(${rangeRapor}),1))&" | Rata-rata Asli: ${avgAsliTxt} | Jumlah Siswa: "&${barisEkspor.length}`;
      setSelFormula(ws, rowSummary, 0, formulaSummary, summaryText);
    }
  }

  // === MERGE SEL ===
  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: colAkhir } }, // Judul
    { s: { r: rowSummary, c: 0 }, e: { r: rowSummary, c: colAkhir } }, // Ringkasan
    { s: { r: rowMetodeBawah, c: 0 }, e: { r: rowMetodeBawah, c: colAkhir } }, // Catatan metode
    ...(rowFootnote >= 0
      ? [{ s: { r: rowFootnote, c: 0 }, e: { r: rowFootnote, c: colAkhir } }]
      : []),
    ...barisIdentitas.map((_, i) => ({
      s: { r: 2 + i, c: isRingkas ? 1 : 2 },
      e: { r: 2 + i, c: colAkhir },
    })),
    // Tanda tangan kiri & kanan
    { s: { r: rowTtdStart, c: 0 }, e: { r: rowTtdStart, c: isRingkas ? 2 : 6 } },
    {
      s: { r: rowTtdStart + 1, c: 0 },
      e: { r: rowTtdStart + 1, c: isRingkas ? 2 : 6 },
    },
    {
      s: { r: rowTtdStart + 5, c: 0 },
      e: { r: rowTtdStart + 5, c: isRingkas ? 2 : 6 },
    },
    {
      s: { r: rowTtdStart + 6, c: 0 },
      e: { r: rowTtdStart + 6, c: isRingkas ? 2 : 6 },
    },
    {
      s: { r: rowTtdStart, c: colTtdKanan },
      e: { r: rowTtdStart, c: colAkhir },
    },
    {
      s: { r: rowTtdStart + 1, c: colTtdKanan },
      e: { r: rowTtdStart + 1, c: colAkhir },
    },
    {
      s: { r: rowTtdStart + 5, c: colTtdKanan },
      e: { r: rowTtdStart + 5, c: colAkhir },
    },
    {
      s: { r: rowTtdStart + 6, c: colTtdKanan },
      e: { r: rowTtdStart + 6, c: colAkhir },
    },
  ];

  if (!isRingkas) {
    barisIdentitas.forEach((_, i) => {
      merges.push({ s: { r: 2 + i, c: 0 }, e: { r: 2 + i, c: 1 } });
    });
    merges.push({ s: { r: 8, c: 0 }, e: { r: 8, c: colAkhir } }); // Keterangan metode atas
    merges.push({
      s: { r: rowHeaderStart, c: 0 },
      e: { r: rowHeaderStart, c: 2 },
    }); // IDENTITAS
    merges.push({
      s: { r: rowHeaderStart, c: 3 },
      e: { r: rowHeaderStart, c: 14 },
    }); // NILAI ASLI
    merges.push({
      s: { r: rowHeaderStart, c: 15 },
      e: { r: rowHeaderStart, c: 26 },
    }); // NILAI KONVERSI
    merges.push({
      s: { r: rowHeaderStart, c: 27 },
      e: { r: rowHeaderStart, c: 29 },
    }); // NILAI RAPOR (3 kolom)
  }
  ws['!merges'] = merges;

  // === GAYA & WARNA ===
  terapkanGayaRentang(ws, 0, 0, 0, colAkhir, {
    font: { name: 'Calibri', sz: 13, bold: true, color: { rgb: '0F172A' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  });

  barisIdentitas.forEach((_, i) => {
    const r = 2 + i;
    terapkanGayaRentang(ws, r, 0, r, colAkhir, {
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
    });
  });

  if (!isRingkas) {
    terapkanGayaRentang(ws, 8, 0, 8, colAkhir, {
      font: { name: 'Calibri', sz: 9.5, italic: true, color: { rgb: '334155' } },
      alignment: { horizontal: 'left', vertical: 'center' },
    });
  }

  // Header Tabel
  if (isRingkas) {
    terapkanGayaRentang(ws, rowHeaderStart, 0, rowHeaderStart, colAkhir, {
      fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
  } else {
    terapkanGayaRentang(ws, rowHeaderStart, 0, rowHeaderStart, 2, {
      fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaRentang(ws, rowHeaderStart, 3, rowHeaderStart, 14, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaRentang(ws, rowHeaderStart, 15, rowHeaderStart, colAkhir, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });

    const rowSub = rowHeaderStart + 1;
    terapkanGayaRentang(ws, rowSub, 0, rowSub, 14, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaRentang(ws, rowSub, 15, rowSub, colAkhir, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaSel(ws, rowSub, 1, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
  }

  // Baris Data
  barisEkspor.forEach((item, idx) => {
    const r = rowDataStart + idx;
    const hasil = item.hasil;
    const diBawahKKM = hasil?.diBawahKKM ?? false;
    const perluRemedial = hasil?.perluRemedial ?? false;
    const tuntas = hasil?.statusKeterangan === 'tuntas';

    terapkanGayaSel(ws, r, 0, {
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaSel(ws, r, 1, {
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });
    terapkanGayaSel(ws, r, 2, {
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_HITAM_TIPIS,
    });

    if (!isRingkas) {
      terapkanGayaRentang(ws, r, 3, r, 14, {
        font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_HITAM_TIPIS,
      });
      terapkanGayaRentang(
        ws,
        r,
        15,
        r,
        26,
        {
          fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
          font: { name: 'Calibri', sz: 10, color: { rgb: '451A03' } },
          alignment: { horizontal: 'center', vertical: 'center' },
          border: BORDER_HITAM_TIPIS,
        },
        '0'
      );
    }

    if (colAsliTotalIdx >= 0) {
      terapkanGayaSel(
        ws,
        r,
        colAsliTotalIdx,
        {
          fill: {
            patternType: 'solid',
            fgColor: { rgb: isRingkas ? 'FFFFFF' : 'FEF9C3' },
          },
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
          alignment: { horizontal: 'center', vertical: 'center' },
          border: BORDER_HITAM_TIPIS,
        },
        '0.0'
      );
    }

    terapkanGayaSel(
      ws,
      r,
      colRaporIdx,
      {
        fill: {
          patternType: 'solid',
          fgColor: {
            rgb: diBawahKKM ? 'FFE4E6' : isRingkas ? 'FFFFFF' : 'FEF08A',
          },
        },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: true,
          color: { rgb: diBawahKKM ? 'BE123C' : '0F172A' },
        },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_HITAM_TIPIS,
      },
      '0'
    );

    if (colKetIdx >= 0) {
      terapkanGayaSel(ws, r, colKetIdx, {
        fill: {
          patternType: 'solid',
          fgColor: {
            rgb: perluRemedial
              ? 'FFE4E6'
              : tuntas
              ? 'DCFCE7'
              : 'F1F5F9',
          },
        },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: perluRemedial || tuntas,
          color: {
            rgb: perluRemedial
              ? 'BE123C'
              : tuntas
              ? '166534'
              : '475569',
          },
        },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_HITAM_TIPIS,
      });
    }

    if (tampilPredikat && colPredIdx >= 0) {
      terapkanGayaSel(ws, r, colPredIdx, {
        fill: {
          patternType: 'solid',
          fgColor: { rgb: diBawahKKM ? 'FFE4E6' : 'FFFFFF' },
        },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: true,
          color: { rgb: diBawahKKM ? 'BE123C' : '0F172A' },
        },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_HITAM_TIPIS,
      });
    }
  });

  // Ringkasan, Catatan Metode, Footnote & Tanda Tangan
  terapkanGayaRentang(ws, rowSummary, 0, rowSummary, colAkhir, {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    alignment: { horizontal: 'left', vertical: 'center' },
  });
  terapkanGayaRentang(ws, rowMetodeBawah, 0, rowMetodeBawah, colAkhir, {
    font: { name: 'Calibri', sz: 9.5, color: { rgb: '334155' } },
    alignment: { horizontal: 'left', vertical: 'center' },
  });
  if (rowFootnote >= 0) {
    terapkanGayaRentang(ws, rowFootnote, 0, rowFootnote, colAkhir, {
      font: { name: 'Calibri', sz: 9.5, italic: true, color: { rgb: '475569' } },
      alignment: { horizontal: 'left', vertical: 'center' },
    });
  }

  [0, 1, 5, 6].forEach((offset) => {
    const r = rowTtdStart + offset;
    const isNama = offset === 5;
    terapkanGayaRentang(ws, r, 0, r, isRingkas ? 2 : 6, {
      font: { name: 'Calibri', sz: 10, bold: isNama, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
    });
    terapkanGayaRentang(ws, r, colTtdKanan, r, colAkhir, {
      font: { name: 'Calibri', sz: 10, bold: isNama, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
    });
  });

  // Lebar kolom
  if (isRingkas) {
    ws['!cols'] = tampilAsliDanKet
      ? [
          { wch: 6 },
          { wch: 30 },
          { wch: 7 },
          { wch: 15 },
          { wch: 13 },
          { wch: 16 },
          ...(tampilPredikat ? [{ wch: 11 }] : []),
        ]
      : [
          { wch: 6 },
          { wch: 34 },
          { wch: 7 },
          { wch: 14 },
          ...(tampilPredikat ? [{ wch: 12 }] : []),
        ];
  } else {
    ws['!cols'] = [
      { wch: 5 },
      { wch: 28 },
      { wch: 6 },
      ...Array(12).fill({ wch: 6.5 }),
      ...Array(12).fill({ wch: 6.5 }),
      { wch: 13 }, // Nilai Asli Total
      { wch: 11 }, // Nilai Rapor
      { wch: 16 }, // Keterangan
      ...(tampilPredikat ? [{ wch: 10 }] : []),
    ];
  }

  ws['!rows'] = aoa.map((_, idx) => ({
    hpt:
      idx === 0 ? 24 : idx >= rowHeaderStart && idx < rowDataStart ? 21 : 19,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    ws,
    isRingkas ? 'Daftar Nilai Rapor' : 'Rekap Lengkap'
  );
  XLSX.utils.book_append_sheet(wb, wsPengaturan, 'Pengaturan');

  const rawArray = new Uint8Array(
    XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  );
  const patchedArray = tambahFreezeDanPageSetup(
    rawArray,
    rowDataStart,
    isRingkas ? 'portrait' : 'landscape',
    opsi.ukuranKertas
  );

  const namaFile = buatNamaFileEkspor(identitas, 'xlsx');
  unduhBlob(
    new Blob([patchedArray.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    namaFile
  );
  return namaFile;
}

export function eksporDokumenPDF(
  daftarSiswa: DataSiswa[],
  daftarHasil: HasilSiswa[],
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData,
  identitas: IdentitasRaporData,
  opsi: OpsiEksporDokumen
): string {
  const barisEkspor = siapkanDataEkspor(daftarSiswa, daftarHasil);
  const statistik = hitungRingkasanStatistik(
    barisEkspor.map((b) => b.hasil),
    barisEkspor.map((b) => b.siswa)
  );
  const adaSiswaDinilai = statistik.jumlahSiswaDinilai > 0;
  const adaBelumLengkap = statistik.jumlahBelumLengkap > 0;
  const isRingkas = opsi.formatIsi === 'ringkas';
  const tampilAsliDanKet = !isRingkas || opsi.sertakanAsliDanKeterangan;
  const tampilPredikat = opsi.predikat.tampilkanPredikat;

  const doc = new jsPDF({
    orientation: isRingkas ? 'portrait' : 'landscape',
    unit: 'mm',
    format: opsi.ukuranKertas === 'A4' ? 'a4' : [210, 330],
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = isRingkas ? 12 : 9;

  // Judul di tengah kapital tebal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isRingkas ? 'DAFTAR NILAI RAPOR' : 'REKAPITULASI KONVERSI NILAI RAPOR',
    pageWidth / 2,
    14,
    { align: 'center' }
  );

  // Blok identitas 2 kolom label & isi tanpa garis
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const infoIdentitas: [string, string][] = [
    ['Nama Sekolah', identitas.namaSekolah.trim() || '-'],
    ['Mata Pelajaran', identitas.mataPelajaran.trim() || '-'],
    ['Kelas', identitas.kelas.trim() || '-'],
    ['Semester', identitas.semester],
    ['Tahun Pelajaran', identitas.tahunPelajaran.trim() || '-'],
  ];

  let curY = 21;
  infoIdentitas.forEach(([label, val]) => {
    doc.text(label, marginX, curY);
    doc.text(`: ${val}`, marginX + 34, curY);
    curY += 4.8;
  });

  const catatanMetode = formatCatatanMetodeEkspor(persentase, konversiCfg);

  if (!isRingkas) {
    curY += 1;
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(catatanMetode, marginX, curY);
    doc.setTextColor(15, 23, 42);
    curY += 4.2;
  } else {
    curY += 2;
  }

  const keysNilai = [...DAFTAR_LM, 'aslm', 'asas'] as const;
  const labelNilaiShort = [
    ...DAFTAR_LM.map((_, i) => `LM${i + 1}`),
    'ASLM',
    'ASAS',
  ];

  // Siapkan header & body tabel
  const headRows: RowInput[] = [];
  if (isRingkas) {
    const hdr: CellInput[] = tampilAsliDanKet
      ? ['No', 'Nama Siswa', 'L/P', 'Nilai Asli Total', 'Nilai Rapor', 'Keterangan']
      : ['No', 'Nama Siswa', 'L/P', 'Nilai Rapor'];
    if (tampilPredikat) hdr.push('Predikat');
    headRows.push(hdr);
  } else {
    const row1: CellInput[] = [
      { content: 'IDENTITAS', colSpan: 3, styles: { halign: 'center' } },
      { content: 'NILAI ASLI', colSpan: 12, styles: { halign: 'center' } },
      {
        content: 'NILAI KONVERSI',
        colSpan: 12,
        styles: { halign: 'center', fillColor: [254, 249, 195] },
      },
      {
        content: 'NILAI RAPOR',
        colSpan: 3,
        styles: { halign: 'center', fillColor: [254, 240, 138] },
      },
    ];
    if (tampilPredikat) {
      row1.push({
        content: 'PREDIKAT',
        rowSpan: 2,
        styles: { halign: 'center', valign: 'middle', fillColor: [241, 245, 249] },
      });
    }
    headRows.push(row1);

    const row2: CellInput[] = [
      'No',
      'Nama Siswa',
      'L/P',
      ...labelNilaiShort,
      ...labelNilaiShort.map((lbl) => ({
        content: lbl,
        styles: { fillColor: [254, 249, 195] as [number, number, number] },
      })),
      {
        content: 'Asli Total',
        styles: { fillColor: [254, 249, 195] as [number, number, number] },
      },
      {
        content: 'Rapor',
        styles: { fillColor: [254, 240, 138] as [number, number, number] },
      },
      {
        content: 'Keterangan',
        styles: { fillColor: [254, 249, 195] as [number, number, number] },
      },
    ];
    headRows.push(row2);
  }

  const bodyRows: RowInput[] = barisEkspor.map(({ nomor, siswa, hasil }) => {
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
    const ketTeks = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');
    const diBawahKKM = hasil?.diBawahKKM ?? false;
    const perluRemedial = hasil?.perluRemedial ?? false;
    const predikat = hitungPredikat(
      belumLengkap ? null : hasil?.nilaiRapor ?? null,
      konversiCfg.kkm,
      opsi.predikat
    );

    if (isRingkas) {
      const row: CellInput[] = [nomor, siswa.nama || '-', siswa.lp || '-'];
      if (tampilAsliDanKet) {
        row.push({ content: teksAsliTotal });
      }
      row.push({
        content: teksRapor,
        styles: {
          fontStyle: 'bold',
          textColor: diBawahKKM ? [190, 18, 60] : [15, 23, 42],
        },
      });
      if (tampilAsliDanKet) {
        row.push({
          content: ketTeks,
          styles: {
            fontStyle: perluRemedial || hasil?.statusKeterangan === 'tuntas' ? 'bold' : 'normal',
            fillColor: perluRemedial
              ? [255, 228, 230]
              : hasil?.statusKeterangan === 'tuntas'
              ? [220, 252, 231]
              : [255, 255, 255],
            textColor: perluRemedial
              ? [190, 18, 60]
              : hasil?.statusKeterangan === 'tuntas'
              ? [22, 101, 52]
              : [71, 85, 105],
          },
        });
      }
      if (tampilPredikat) {
        row.push({
          content: predikat,
          styles: {
            fontStyle: 'bold',
            textColor: diBawahKKM ? [190, 18, 60] : [15, 23, 42],
          },
        });
      }
      return row;
    }

    const asliCols: CellInput[] = keysNilai.map((k) => {
      const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
      if (parsed.kosong || parsed.angka === null) return '';
      return formatAngkaId(parsed.angka, 2);
    });

    const konvCols: CellInput[] = keysNilai.map((k) => {
      const kVal = hasil?.konversi[k] ?? null;
      return {
        content: kVal === null ? '-' : formatAngkaId(kVal, 0),
        styles: { fillColor: [254, 249, 195] as [number, number, number] },
      };
    });

    const row: CellInput[] = [
      nomor,
      siswa.nama || '-',
      siswa.lp || '-',
      ...asliCols,
      ...konvCols,
      {
        content: teksAsliTotal,
        styles: {
          fillColor: [254, 249, 195],
          fontStyle: 'bold',
        },
      },
      {
        content: teksRapor,
        styles: {
          fontStyle: 'bold',
          fillColor: diBawahKKM ? [255, 228, 230] : [254, 240, 138],
          textColor: diBawahKKM ? [190, 18, 60] : [15, 23, 42],
        },
      },
      {
        content: ketTeks,
        styles: {
          fontStyle: perluRemedial || hasil?.statusKeterangan === 'tuntas' ? 'bold' : 'normal',
          fillColor: perluRemedial
            ? [255, 228, 230]
            : hasil?.statusKeterangan === 'tuntas'
            ? [220, 252, 231]
            : [241, 245, 249],
          textColor: perluRemedial
            ? [190, 18, 60]
            : hasil?.statusKeterangan === 'tuntas'
            ? [22, 101, 52]
            : [71, 85, 105],
        },
      },
    ];

    if (tampilPredikat) {
      row.push({
        content: predikat,
        styles: {
          fontStyle: 'bold',
          textColor: diBawahKKM ? [190, 18, 60] : [15, 23, 42],
        },
      });
    }
    return row;
  });

  const columnStyles: Record<number, Record<string, unknown>> = isRingkas
    ? tampilAsliDanKet
      ? {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 12 },
          3: { halign: 'center', cellWidth: 23 },
          4: { halign: 'center', cellWidth: 20 },
          5: { halign: 'center', cellWidth: 26 },
        }
      : {
          0: { halign: 'center', cellWidth: 12 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 14 },
          3: { halign: 'center', cellWidth: 26 },
        }
    : {
        0: { halign: 'center', cellWidth: 7 },
        1: { halign: 'left', cellWidth: 28 },
        2: { halign: 'center', cellWidth: 7 },
        27: { halign: 'center', cellWidth: 11 },
        28: { halign: 'center', cellWidth: 10 },
        29: { halign: 'center', cellWidth: 18 },
      };

  if (isRingkas && tampilPredikat) {
    columnStyles[tampilAsliDanKet ? 6 : 4] = { halign: 'center', cellWidth: 18 };
  } else if (!isRingkas && tampilPredikat) {
    columnStyles[30] = { halign: 'center', cellWidth: 11 };
  }

  autoTable(doc, {
    startY: curY,
    head: headRows,
    body: bodyRows,
    theme: 'grid',
    showHead: 'everyPage',
    margin: { top: 12, right: marginX, bottom: 16, left: marginX },
    styles: {
      font: 'helvetica',
      fontSize: isRingkas ? 9 : 5.8,
      cellPadding: isRingkas ? 2.1 : 0.85,
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
      halign: 'center',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
    },
    columnStyles,
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? curY + 10;

  // Ringkasan + Catatan Metode + Catatan Belum Lengkap
  let summaryY = finalY + 5.5;
  if (summaryY > pageHeight - 24) {
    doc.addPage();
    summaryY = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Nilai Tertinggi: ${
      adaSiswaDinilai ? formatAngkaId(statistik.nilaiTertinggi, 0) : '-'
    } | Nilai Terendah: ${
      adaSiswaDinilai ? formatAngkaId(statistik.nilaiTerendah, 0) : '-'
    } | Rata-rata Rapor: ${
      adaSiswaDinilai ? formatAngkaId(statistik.rataRataKelas, 1) : '-'
    } | Rata-rata Asli: ${
      adaSiswaDinilai ? formatAngkaId(statistik.rataRataNilaiAsliKelas, 1) : '-'
    } | Jumlah Siswa: ${barisEkspor.length}`,
    marginX,
    summaryY
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  summaryY += 4.3;
  doc.text(catatanMetode, marginX, summaryY);

  if (adaBelumLengkap) {
    summaryY += 4.2;
    doc.setFont('helvetica', 'italic');
    doc.text(
      'Catatan (-): Nilai belum lengkap, menunggu ASLM/ASAS.',
      marginX,
      summaryY
    );
  }

  doc.setTextColor(15, 23, 42);

  // Blok tanda tangan utuh (tidak boleh terpotong di tengah halaman)
  let ttdY = summaryY + 8;
  const tinggiBlokTtd = 38;
  if (ttdY + tinggiBlokTtd > pageHeight - 14) {
    doc.addPage();
    ttdY = 18;
  }

  const xKiri = marginX + 4;
  const xKanan = pageWidth - marginX - 68;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Mengetahui,', xKiri, ttdY);
  doc.text('Kepala Sekolah', xKiri, ttdY + 5);

  doc.text(formatTempatTanggal(identitas), xKanan, ttdY);
  doc.text('Guru Mata Pelajaran', xKanan, ttdY + 5);

  const yNamaTtd = ttdY + 25;
  doc.setFont('helvetica', 'bold');
  doc.text(
    identitas.namaKepalaSekolah.trim() ||
      '........................................',
    xKiri,
    yNamaTtd
  );
  doc.text(
    identitas.namaGuru.trim() || '........................................',
    xKanan,
    yNamaTtd
  );

  doc.setFont('helvetica', 'normal');
  doc.text(
    `NIP. ${
      identitas.nipKepalaSekolah.trim() || '................................'
    }`,
    xKiri,
    yNamaTtd + 4.8
  );
  doc.text(
    `NIP. ${identitas.nipGuru.trim() || '................................'}`,
    xKanan,
    yNamaTtd + 4.8
  );

  // Footer kecil di tiap halaman: "Halaman x dari y"
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Halaman ${p} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const namaFile = buatNamaFileEkspor(identitas, 'pdf');
  doc.save(namaFile);
  return namaFile;
}

function escapeCsv(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function eksporDokumenCSV(
  daftarSiswa: DataSiswa[],
  daftarHasil: HasilSiswa[],
  konversiCfg: PengaturanKonversiData,
  identitas: IdentitasRaporData,
  opsi: OpsiEksporDokumen
): string {
  const barisEkspor = siapkanDataEkspor(daftarSiswa, daftarHasil);
  const isRingkas = opsi.formatIsi === 'ringkas';
  const tampilAsliDanKet = !isRingkas || opsi.sertakanAsliDanKeterangan;
  const tampilPredikat = opsi.predikat.tampilkanPredikat;
  const keysNilai = [...DAFTAR_LM, 'aslm', 'asas'] as const;

  const lines: string[] = [];

  if (isRingkas) {
    const header = tampilAsliDanKet
      ? ['No', 'Nama Siswa', 'L/P', 'Nilai Asli Total', 'Nilai Rapor', 'Keterangan']
      : ['No', 'Nama Siswa', 'L/P', 'Nilai Rapor'];
    if (tampilPredikat) header.push('Predikat');
    lines.push(header.map(escapeCsv).join(','));

    barisEkspor.forEach(({ nomor, siswa, hasil }) => {
      const belumLengkap = hasil?.belumLengkap ?? false;
      const nr =
        !belumLengkap &&
        hasil?.nilaiRapor !== null &&
        hasil?.nilaiRapor !== undefined
          ? formatAngkaId(hasil.nilaiRapor, 0)
          : '-';
      const asliTotal =
        !belumLengkap &&
        hasil?.nilaiAsliTotal !== null &&
        hasil?.nilaiAsliTotal !== undefined
          ? formatAngkaId(hasil.nilaiAsliTotal, 1)
          : '-';
      const ket = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');

      const row: (string | number)[] = tampilAsliDanKet
        ? [nomor, siswa.nama || '', siswa.lp || '', asliTotal, nr, ket]
        : [nomor, siswa.nama || '', siswa.lp || '', nr];
      if (tampilPredikat) {
        row.push(
          hitungPredikat(
            belumLengkap ? null : hasil?.nilaiRapor ?? null,
            konversiCfg.kkm,
            opsi.predikat
          )
        );
      }
      lines.push(row.map(escapeCsv).join(','));
    });
  } else {
    const labelAsli = [
      ...DAFTAR_LM.map((_, i) => `LM ${i + 1} Asli`),
      'ASLM Asli',
      'ASAS Asli',
    ];
    const labelKonv = [
      ...DAFTAR_LM.map((_, i) => `LM ${i + 1} Konversi`),
      'ASLM Konversi',
      'ASAS Konversi',
    ];
    const header = [
      'No',
      'Nama Siswa',
      'L/P',
      ...labelAsli,
      ...labelKonv,
      'Nilai Asli Total',
      'Nilai Rapor',
      'Keterangan',
    ];
    if (tampilPredikat) header.push('Predikat');
    lines.push(header.map(escapeCsv).join(','));

    barisEkspor.forEach(({ nomor, siswa, hasil }) => {
      const belumLengkap = hasil?.belumLengkap ?? false;
      const asliVals = keysNilai.map((k) => {
        const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
        if (parsed.kosong || parsed.angka === null) return '';
        return String(parsed.angka);
      });
      const konvVals = keysNilai.map((k) => {
        const kVal = hasil?.konversi[k] ?? null;
        return kVal === null ? '-' : formatAngkaId(kVal, 0);
      });
      const asliTotal =
        !belumLengkap &&
        hasil?.nilaiAsliTotal !== null &&
        hasil?.nilaiAsliTotal !== undefined
          ? formatAngkaId(hasil.nilaiAsliTotal, 1)
          : '-';
      const nr =
        !belumLengkap &&
        hasil?.nilaiRapor !== null &&
        hasil?.nilaiRapor !== undefined
          ? formatAngkaId(hasil.nilaiRapor, 0)
          : '-';
      const ket = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');

      const row: (string | number)[] = [
        nomor,
        siswa.nama || '',
        siswa.lp || '',
        ...asliVals,
        ...konvVals,
        asliTotal,
        nr,
        ket,
      ];
      if (tampilPredikat) {
        row.push(
          hitungPredikat(
            belumLengkap ? null : hasil?.nilaiRapor ?? null,
            konversiCfg.kkm,
            opsi.predikat
          )
        );
      }
      lines.push(row.map(escapeCsv).join(','));
    });
  }

  const namaFile = buatNamaFileEkspor(identitas, 'csv');
  const csvContent = '\uFEFF' + lines.join('\r\n');
  unduhBlob(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    namaFile
  );
  return namaFile;
}
