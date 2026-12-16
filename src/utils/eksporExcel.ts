import XLSX from 'xlsx-js-style';
import {
  DAFTAR_LM,
  DataSiswa,
  HasilSiswa,
  MetodeNilaiRapor,
  ModePembulatanBulat,
  PengaturanKonversiData,
  PengaturanPersentaseData,
  RingkasanStatistikData,
} from '../types/rapor';
import {
  LABEL_METODE_RAPOR,
  LABEL_PEMBULATAN_BULAT,
  formatAngkaId,
  formatCatatanMetodeEkspor,
  formatTeksKeterangan,
  hitungRingkasanStatistik,
  parseNilaiInput,
} from './perhitungan';

type CellStyle = Record<string, unknown>;
type StyledCell = XLSX.CellObject & { s?: CellStyle };

const BORDER_TIPIS = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const BORDER_KUNING = {
  top: { style: 'thin', color: { rgb: 'EAB308' } },
  bottom: { style: 'thin', color: { rgb: 'EAB308' } },
  left: { style: 'thin', color: { rgb: 'EAB308' } },
  right: { style: 'thin', color: { rgb: 'EAB308' } },
};

const BORDER_HEADER_GELAP = {
  top: { style: 'thin', color: { rgb: '475569' } },
  bottom: { style: 'thin', color: { rgb: '475569' } },
  left: { style: 'thin', color: { rgb: '475569' } },
  right: { style: 'thin', color: { rgb: '475569' } },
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

function buatFormulaKonversi(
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
    ? `IF(COUNT(${colRange})<COUNTA($B$${excelFirstRow}:$B$${excelLastRow}),0,MIN(${colRange}))`
    : `MIN(${colRange})`;
  const maxExpr = `MAX(${colRange})`;

  // $J$5 = Nilai Tertinggi, $J$6 = KKM
  const rawPropExpr = `$J$6+((${valExpr}-${minExpr})/(${maxExpr}-${minExpr}))*($J$5-$J$6)`;
  const propBulatExpr = `IF(${maxExpr}=${minExpr},$J$6,${bungkusPembulatanExcel(
    rawPropExpr,
    pembulatan
  )})`;

  let exprBulat: string;
  if (metode === 'tanpa_konversi') {
    exprBulat = bungkusPembulatanExcel(valExpr, pembulatan);
  } else if (metode === 'konversi_di_bawah_kkm') {
    exprBulat = `IF(${valExpr}>=$J$6,${bungkusPembulatanExcel(
      valExpr,
      pembulatan
    )},${propBulatExpr})`;
  } else {
    exprBulat = propBulatExpr;
  }

  return isiNolJikaKosong
    ? exprBulat
    : `IF(${colAsli}${excelRow}="","-",${exprBulat})`;
}

export function eksporKeExcel(
  daftarSiswa: DataSiswa[],
  daftarHasil: HasilSiswa[],
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData
): string {
  const totalPersen = persentase.lm + persentase.asas;
  const persenTepat = Math.abs(totalPersen - 100) < 0.001;
  const statistik: RingkasanStatistikData = hitungRingkasanStatistik(
    daftarHasil,
    daftarSiswa
  );
  const adaSiswaDinilai = statistik.jumlahSiswaDinilai > 0;
  const jumlahTuntas = daftarHasil.filter(
    (h) => h?.statusKeterangan === 'tuntas'
  ).length;
  const metode = konversiCfg.metodePerhitungan;
  const pembulatan = konversiCfg.pembulatanKonversi ?? 'terdekat';
  const anggapKosongNol = Boolean(konversiCfg.anggapKosongNol);

  const labelKolomNilai = [
    ...DAFTAR_LM.map((_, i) => `LM ${i + 1}`),
    'ASAS',
  ];

  // Total 28 kolom (index 0..27 -> A..AB):
  // 0..2 (A..C): IDENTITAS
  // 3..13 (D..N): NILAI ASLI (11 kolom)
  // 14..24 (O..Y): NILAI KONVERSI (11 kolom)
  // 25 (Z): Nilai Asli Total, 26 (AA): Nilai Rapor, 27 (AB): Keterangan
  const totalKolom = 28;
  const colAkhir = totalKolom - 1;
  const aoa: (string | number | null)[][] = [];

  // Baris 0 (Excel Row 1): Judul Utama
  aoa.push(['DAFTAR KONVERSI NILAI RAPOR']);
  // Baris 1 (Excel Row 2): Tanggal Ekspor, Metode & Pembulatan
  aoa.push([
    `Diekspor pada: ${new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })} · Metode: ${LABEL_METODE_RAPOR[metode]} · Pembulatan: ${LABEL_PEMBULATAN_BULAT[pembulatan]}`,
  ]);
  // Baris 2 (Excel Row 3): Spasi
  aoa.push([]);

  // Baris 3..9 (Excel Rows 4..10): Kartu Pengaturan & Ringkasan Statistik
  const barisPengaturan0 = Array(totalKolom).fill(null);
  barisPengaturan0[0] = 'PENGATURAN PERSENTASE NILAI RAPOR';
  barisPengaturan0[6] = 'PENGATURAN NILAI KONVERSI';
  barisPengaturan0[11] = 'RINGKASAN STATISTIK KELAS';
  aoa.push(barisPengaturan0);

  // Baris 4 (Excel Row 5): %LM (E5), Nilai Tertinggi (J5), Rapor Tertinggi/Terendah (O5)
  const barisPengaturan1 = Array(totalKolom).fill(null);
  barisPengaturan1[0] = 'Sumatif Lingkup Materi (LM)';
  barisPengaturan1[4] = persentase.lm / 100;
  barisPengaturan1[6] = 'Nilai Tertinggi';
  barisPengaturan1[9] = konversiCfg.nilaiTertinggi;
  barisPengaturan1[11] = 'Rapor Tertinggi / Terendah';
  barisPengaturan1[14] = adaSiswaDinilai
    ? `${formatAngkaId(statistik.nilaiTertinggi, 0)} / ${formatAngkaId(
        statistik.nilaiTerendah,
        0
      )}`
    : '-';
  aoa.push(barisPengaturan1);

  // Baris 5 (Excel Row 6): %ASAS (E6), KKM (J6), Rata-rata Rapor (O6)
  const barisPengaturan2 = Array(totalKolom).fill(null);
  barisPengaturan2[0] = 'Sumatif Akhir Semester / ASAS / UAS';
  barisPengaturan2[4] = persentase.asas / 100;
  barisPengaturan2[6] = 'KKM';
  barisPengaturan2[9] = konversiCfg.kkm;
  barisPengaturan2[11] = 'Rata-rata Nilai Rapor';
  barisPengaturan2[14] =
    adaSiswaDinilai && statistik.rataRataKelas !== null
      ? Number((Math.round((statistik.rataRataKelas + 1e-9) * 10) / 10).toFixed(1))
      : '-';
  aoa.push(barisPengaturan2);

  // Baris 6 (Excel Row 7): Total Persentase (E7), Rentang Konversi (J7), Rata-rata Asli (O7)
  const barisPengaturan3 = Array(totalKolom).fill(null);
  barisPengaturan3[0] = 'Total Persentase';
  barisPengaturan3[4] = totalPersen / 100;
  barisPengaturan3[6] = 'Rentang Konversi';
  barisPengaturan3[9] = `${konversiCfg.kkm} – ${konversiCfg.nilaiTertinggi}`;
  barisPengaturan3[11] = 'Rata-rata Nilai Asli';
  barisPengaturan3[14] =
    adaSiswaDinilai && statistik.rataRataNilaiAsliKelas !== null
      ? Number(
          (
            Math.round((statistik.rataRataNilaiAsliKelas + 1e-9) * 10) / 10
          ).toFixed(1)
        )
      : '-';
  aoa.push(barisPengaturan3);

  // Baris 7 (Excel Row 8): Status Persentase (E8), Metode (J8), Tuntas (O8)
  const barisPengaturan4 = Array(totalKolom).fill(null);
  barisPengaturan4[0] = 'Status Persentase';
  barisPengaturan4[4] = persenTepat ? 'Tepat 100%' : 'Harus 100%';
  barisPengaturan4[6] = 'Metode Nilai Rapor';
  barisPengaturan4[9] = LABEL_METODE_RAPOR[metode];
  barisPengaturan4[11] = 'Tuntas (≥ KKM)';
  barisPengaturan4[14] = `${jumlahTuntas} siswa`;
  aoa.push(barisPengaturan4);

  // Baris 8 (Excel Row 9): Jumlah Baris (E9), Pembulatan (J9), Perlu Remedial (O9)
  const barisPengaturan5 = Array(totalKolom).fill(null);
  barisPengaturan5[0] = 'Jumlah Baris Siswa';
  barisPengaturan5[4] = `${daftarSiswa.length} baris`;
  barisPengaturan5[6] = 'Pembulatan Konversi';
  barisPengaturan5[9] = LABEL_PEMBULATAN_BULAT[pembulatan];
  barisPengaturan5[11] = 'Perlu Remedial';
  barisPengaturan5[14] = `${statistik.jumlahPerluRemedial} siswa`;
  aoa.push(barisPengaturan5);

  // Baris 9 (Excel Row 10): Anggap Kosong=0 (J10), Belum Lengkap (O10)
  const barisPengaturan6 = Array(totalKolom).fill(null);
  barisPengaturan6[6] = 'Anggap Nilai Kosong = 0';
  barisPengaturan6[9] = anggapKosongNol ? 'Ya' : 'Tidak';
  barisPengaturan6[11] = 'Belum Lengkap';
  barisPengaturan6[14] = `${statistik.jumlahBelumLengkap} siswa`;
  aoa.push(barisPengaturan6);

  // Baris 10 (Excel Row 11): Spasi
  aoa.push([]);

  // Baris 11 (Excel Row 12): Header Grup
  const headerGrup: (string | null)[] = [
    'IDENTITAS',
    null,
    null,
    'NILAI ASLI',
    ...Array(10).fill(null),
    'NILAI KONVERSI (OTOMATIS · BILANGAN BULAT)',
    ...Array(10).fill(null),
    'NILAI RAPOR',
    null,
    null,
  ];
  aoa.push(headerGrup);

  // Baris 12 (Excel Row 13): Header Sub-kolom
  const headerSubKolom: string[] = [
    'No',
    'Nama Siswa',
    'L/P',
    ...labelKolomNilai,
    ...labelKolomNilai,
    'Nilai Asli Total',
    'Nilai Rapor',
    'Keterangan',
  ];
  aoa.push(headerSubKolom);

  // Baris 13+ (Excel Row 14+): Data Siswa
  const barisMulaiData = 13; // 0-indexed -> Excel Row 14
  const keysNilai = [...DAFTAR_LM, 'asas'] as const;

  daftarSiswa.forEach((siswa, idx) => {
    const hasil = daftarHasil[idx];
    const belumLengkap = hasil?.belumLengkap ?? false;
    const nilaiAsliSel = keysNilai.map((k) => {
      const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
      if (parsed.kosong || parsed.angka === null) return null;
      return parsed.angka;
    });

    const nilaiKonversiSel = keysNilai.map((k) => {
      const kVal = hasil?.konversi[k] ?? null;
      return kVal === null ? '-' : kVal;
    });

    const asliTotalSel: number | string =
      !belumLengkap &&
      hasil?.nilaiAsliTotal !== null &&
      hasil?.nilaiAsliTotal !== undefined
        ? hasil.nilaiAsliTotal
        : '-';

    const raporSel: number | string =
      !belumLengkap &&
      hasil?.nilaiRapor !== null &&
      hasil?.nilaiRapor !== undefined
        ? hasil.nilaiRapor
        : '-';

    const ketSel = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');

    aoa.push([
      idx + 1,
      siswa.nama || '',
      siswa.lp || '',
      ...nilaiAsliSel,
      ...nilaiKonversiSel,
      asliTotalSel,
      raporSel,
      ketSel,
    ]);
  });

  // Catatan metode di bawah tabel + catatan kaki belum lengkap
  const rowCatatanMetode = aoa.length + 1;
  aoa.push([]);
  aoa.push([formatCatatanMetodeEkspor(persentase, konversiCfg)]);

  let rowCatatanBelumLengkap = -1;
  if (statistik.jumlahBelumLengkap > 0) {
    rowCatatanBelumLengkap = aoa.length;
    aoa.push(['Catatan (-): Nilai belum lengkap, menunggu ASAS.']);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // === SUNTIKKAN RUMUS EXCEL DINAMIS ===
  const excelFirstRow = barisMulaiData + 1;
  const excelLastRow = barisMulaiData + daftarSiswa.length;

  const fmtPct = (v: number) => (Number.isInteger(v) ? '0%' : '0.0%');
  (ws['E5'] as StyledCell).z = fmtPct(persentase.lm);
  (ws['E6'] as StyledCell).z = fmtPct(persentase.asas);
  setSelFormula(ws, 6, 4, 'SUM(E5:E6)', totalPersen / 100, fmtPct(totalPersen));

  setSelFormula(
    ws,
    6,
    9,
    'J6&" – "&J5',
    `${konversiCfg.kkm} – ${konversiCfg.nilaiTertinggi}`
  );
  setSelFormula(
    ws,
    7,
    4,
    'IF(ABS(E7-1)<0.001,"Tepat 100%","Harus 100%")',
    persenTepat ? 'Tepat 100%' : 'Harus 100%'
  );

  // Rumus Ringkasan Statistik Kelas (O5:O10) mengacu ke Z (Asli Total), AA (Rapor), AB (Keterangan)
  const rangeAsliTotal = `Z${excelFirstRow}:Z${excelLastRow}`;
  const rangeRapor = `AA${excelFirstRow}:AA${excelLastRow}`;
  const rangeKet = `AB${excelFirstDataColRange(excelFirstRow, excelLastRow)}`;
  setSelFormula(
    ws,
    4,
    14,
    `IF(COUNT(${rangeRapor})=0,"-",MAX(${rangeRapor})&" / "&MIN(${rangeRapor}))`,
    adaSiswaDinilai
      ? `${formatAngkaId(statistik.nilaiTertinggi, 0)} / ${formatAngkaId(
          statistik.nilaiTerendah,
          0
        )}`
      : '-'
  );
  setSelFormula(
    ws,
    5,
    14,
    `IF(COUNT(${rangeRapor})=0,"-",ROUND(AVERAGE(${rangeRapor}),1))`,
    adaSiswaDinilai && statistik.rataRataKelas !== null
      ? Number((Math.round((statistik.rataRataKelas + 1e-9) * 10) / 10).toFixed(1))
      : '-',
    '0.0'
  );
  setSelFormula(
    ws,
    6,
    14,
    `IF(COUNT(${rangeAsliTotal})=0,"-",ROUND(AVERAGE(${rangeAsliTotal}),1))`,
    adaSiswaDinilai && statistik.rataRataNilaiAsliKelas !== null
      ? Number(
          (
            Math.round((statistik.rataRataNilaiAsliKelas + 1e-9) * 10) / 10
          ).toFixed(1)
        )
      : '-',
    '0.0'
  );
  setSelFormula(
    ws,
    7,
    14,
    `COUNTIF(${rangeKet},"Tuntas")&" siswa"`,
    `${jumlahTuntas} siswa`
  );
  setSelFormula(
    ws,
    8,
    14,
    `COUNTIF(${rangeKet},"Perlu Remedial")&" siswa"`,
    `${statistik.jumlahPerluRemedial} siswa`
  );
  setSelFormula(
    ws,
    9,
    14,
    `COUNTIF(${rangeKet},"Belum lengkap")&" siswa"`,
    `${statistik.jumlahBelumLengkap} siswa`
  );

  // Rumus per baris siswa
  daftarSiswa.forEach((_, idx) => {
    const r = barisMulaiData + idx;
    const excelRow = r + 1;
    const hasil = daftarHasil[idx];
    const belumLengkap = hasil?.belumLengkap ?? false;

    // 11 kolom Nilai Konversi (O..Y), bilangan bulat tanpa desimal ('0')
    for (let i = 0; i < 11; i++) {
      const colAsli = XLSX.utils.encode_col(3 + i);
      const k = keysNilai[i];
      const kVal = hasil?.konversi[k] ?? null;
      const cached = kVal === null ? '-' : kVal;
      const isiNolJikaKosong = anggapKosongNol && i >= 10;
      const formulaKonv = buatFormulaKonversi(
        colAsli,
        excelRow,
        excelFirstRow,
        excelLastRow,
        metode,
        pembulatan,
        isiNolJikaKosong
      );
      setSelFormula(ws, r, 14 + i, formulaKonv, cached, '0');
    }

    // Z (25): Nilai Asli Total (1 desimal)
    const cachedAsliTotal =
      !belumLengkap &&
      hasil?.nilaiAsliTotal !== null &&
      hasil?.nilaiAsliTotal !== undefined
        ? hasil.nilaiAsliTotal
        : '-';
    const formulaAsliTotal = anggapKosongNol
      ? `IF(AND(COUNT(D${excelRow}:N${excelRow})=0,B${excelRow}=""),"-",(IF(COUNT(D${excelRow}:M${excelRow})>0,AVERAGE(D${excelRow}:M${excelRow}),0)*$E$5)+(IF(N${excelRow}="",0,N${excelRow})*$E$6))`
      : `IF(OR(COUNT(D${excelRow}:M${excelRow})=0,N${excelRow}=""),"-",(AVERAGE(D${excelRow}:M${excelRow})*$E$5)+(N${excelRow}*$E$6))`;
    setSelFormula(ws, r, 25, formulaAsliTotal, cachedAsliTotal, '0.0');

    // AA (26): Nilai Rapor (bilangan bulat sesuai mode pembulatan)
    const cachedRapor =
      !belumLengkap &&
      hasil?.nilaiRapor !== null &&
      hasil?.nilaiRapor !== undefined
        ? hasil.nilaiRapor
        : '-';
    const konvNolExpr = metode === 'tanpa_konversi' ? '0' : '$J$6';
    const raporRataExpr = anggapKosongNol
      ? `(IF(COUNT(O${excelRow}:X${excelRow})>0,AVERAGE(O${excelRow}:X${excelRow}),${konvNolExpr})*$E$5)+(Y${excelRow}*$E$6)`
      : `(AVERAGE(O${excelRow}:X${excelRow})*$E$5)+(Y${excelRow}*$E$6)`;
    const raporBulatExpr = bungkusPembulatanExcel(raporRataExpr, pembulatan);
    const formulaRapor = anggapKosongNol
      ? `IF(AND(COUNT(D${excelRow}:N${excelRow})=0,B${excelRow}=""),"-",${raporBulatExpr})`
      : `IF(OR(COUNT(D${excelRow}:M${excelRow})=0,N${excelRow}=""),"-",${raporBulatExpr})`;
    setSelFormula(ws, r, 26, formulaRapor, cachedRapor, '0');

    // AB (27): Keterangan (selalu memakai Nilai Asli Total Z vs KKM $J$6)
    const ketCached = formatTeksKeterangan(hasil?.statusKeterangan ?? 'kosong');
    const formulaKet = anggapKosongNol
      ? `IF(Z${excelRow}="-","-",IF(Z${excelRow}<$J$6,"Perlu Remedial","Tuntas"))`
      : `IF(AND(COUNT(D${excelRow}:N${excelRow})=0,B${excelRow}=""),"-",IF(Z${excelRow}="-","Belum lengkap",IF(Z${excelRow}<$J$6,"Perlu Remedial","Tuntas")))`;
    setSelFormula(ws, r, 27, formulaKet, ketCached);
  });

  // Merge sel
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: colAkhir } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: colAkhir } },
    { s: { r: rowCatatanMetode, c: 0 }, e: { r: rowCatatanMetode, c: colAkhir } },
    ...(rowCatatanBelumLengkap >= 0
      ? [
          {
            s: { r: rowCatatanBelumLengkap, c: 0 },
            e: { r: rowCatatanBelumLengkap, c: colAkhir },
          },
        ]
      : []),

    // Blok Persentase
    { s: { r: 3, c: 0 }, e: { r: 3, c: 4 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 3 } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: 3 } },
    { s: { r: 6, c: 0 }, e: { r: 6, c: 3 } },
    { s: { r: 7, c: 0 }, e: { r: 7, c: 3 } },
    { s: { r: 8, c: 0 }, e: { r: 8, c: 3 } },

    // Blok Konversi
    { s: { r: 3, c: 6 }, e: { r: 3, c: 9 } },
    { s: { r: 4, c: 6 }, e: { r: 4, c: 8 } },
    { s: { r: 5, c: 6 }, e: { r: 5, c: 8 } },
    { s: { r: 6, c: 6 }, e: { r: 6, c: 8 } },
    { s: { r: 7, c: 6 }, e: { r: 7, c: 8 } },
    { s: { r: 8, c: 6 }, e: { r: 8, c: 8 } },
    { s: { r: 9, c: 6 }, e: { r: 9, c: 8 } },

    // Blok Ringkasan Statistik
    { s: { r: 3, c: 11 }, e: { r: 3, c: 15 } },
    { s: { r: 4, c: 11 }, e: { r: 4, c: 13 } },
    { s: { r: 4, c: 14 }, e: { r: 4, c: 15 } },
    { s: { r: 5, c: 11 }, e: { r: 5, c: 13 } },
    { s: { r: 5, c: 14 }, e: { r: 5, c: 15 } },
    { s: { r: 6, c: 11 }, e: { r: 6, c: 13 } },
    { s: { r: 6, c: 14 }, e: { r: 6, c: 15 } },
    { s: { r: 7, c: 11 }, e: { r: 7, c: 13 } },
    { s: { r: 7, c: 14 }, e: { r: 7, c: 15 } },
    { s: { r: 8, c: 11 }, e: { r: 8, c: 13 } },
    { s: { r: 8, c: 14 }, e: { r: 8, c: 15 } },
    { s: { r: 9, c: 11 }, e: { r: 9, c: 13 } },
    { s: { r: 9, c: 14 }, e: { r: 9, c: 15 } },

    // Header Grup Tabel
    { s: { r: 11, c: 0 }, e: { r: 11, c: 2 } },
    { s: { r: 11, c: 3 }, e: { r: 11, c: 13 } },
    { s: { r: 11, c: 14 }, e: { r: 11, c: 24 } },
    { s: { r: 11, c: 25 }, e: { r: 11, c: 27 } },
  ];

  // === GAYA & WARNA EXCEL ===
  terapkanGayaRentang(ws, 0, 0, 0, colAkhir, {
    fill: { patternType: 'solid', fgColor: { rgb: '3730A3' } },
    font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  });
  terapkanGayaRentang(ws, 1, 0, 1, colAkhir, {
    fill: { patternType: 'solid', fgColor: { rgb: 'EEF2FF' } },
    font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '312E81' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: { bottom: { style: 'medium', color: { rgb: '4338CA' } } },
  });

  terapkanGayaRentang(ws, 3, 0, 3, 4, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FDE047' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_KUNING,
  });
  terapkanGayaRentang(ws, 3, 6, 3, 9, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FDE047' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_KUNING,
  });
  terapkanGayaRentang(ws, 3, 11, 3, 15, {
    fill: { patternType: 'solid', fgColor: { rgb: '1E293B' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_HEADER_GELAP,
  });

  for (let r = 4; r <= 9; r++) {
    if (r <= 8) {
      const isTotalRow = r === 6;
      const isStatusRow = r === 7;
      terapkanGayaRentang(ws, r, 0, r, 3, {
        fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
        font: { name: 'Calibri', sz: 10, bold: isTotalRow, color: { rgb: '451A03' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: BORDER_KUNING,
      });
      terapkanGayaSel(ws, r, 4, {
        fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: true,
          color: {
            rgb:
              isTotalRow || isStatusRow
                ? persenTepat
                  ? '15803D'
                  : 'B91C1C'
                : '0F172A',
          },
        },
        alignment: { horizontal: 'right', vertical: 'center' },
        border: BORDER_KUNING,
      });
    }

    terapkanGayaRentang(ws, r, 6, r, 8, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
      font: { name: 'Calibri', sz: 10, bold: false, color: { rgb: '451A03' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: BORDER_KUNING,
    });
    terapkanGayaSel(ws, r, 9, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_KUNING,
    });

    terapkanGayaRentang(ws, r, 11, r, 13, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '334155' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: BORDER_TIPIS,
    });
    terapkanGayaRentang(ws, r, 14, r, 15, {
      fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
      font: {
        name: 'Calibri',
        sz: 10,
        bold: true,
        color: {
          rgb:
            r === 8 && statistik.jumlahPerluRemedial > 0
              ? 'BE123C'
              : r === 7
              ? '166534'
              : r === 4
              ? '3730A3'
              : '0F172A',
        },
      },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_TIPIS,
    });
  }

  // Header Tabel Bertingkat
  terapkanGayaRentang(ws, 11, 0, 11, 2, {
    fill: { patternType: 'solid', fgColor: { rgb: '1E293B' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_HEADER_GELAP,
  });
  terapkanGayaRentang(ws, 11, 3, 11, 13, {
    fill: { patternType: 'solid', fgColor: { rgb: '3730A3' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_HEADER_GELAP,
  });
  terapkanGayaRentang(ws, 11, 14, 11, 24, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FDE68A' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_KUNING,
  });
  terapkanGayaRentang(ws, 11, 25, 11, 27, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FCD34D' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_KUNING,
  });

  terapkanGayaRentang(ws, 12, 0, 12, 2, {
    fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_TIPIS,
  });
  terapkanGayaSel(ws, 12, 1, {
    fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: BORDER_TIPIS,
  });
  terapkanGayaRentang(ws, 12, 3, 12, 13, {
    fill: { patternType: 'solid', fgColor: { rgb: 'E0E7FF' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E1B4B' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_TIPIS,
  });
  terapkanGayaRentang(ws, 12, 14, 12, 25, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_KUNING,
  });
  terapkanGayaSel(ws, 12, 26, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FEF08A' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_KUNING,
  });
  terapkanGayaSel(ws, 12, 27, {
    fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_KUNING,
  });

  // Baris Data Siswa
  daftarSiswa.forEach((_, idx) => {
    const r = barisMulaiData + idx;
    const hasil = daftarHasil[idx];
    const zebraBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const diBawahKKM = hasil?.diBawahKKM ?? false;
    const perluRemedial = hasil?.perluRemedial ?? false;
    const tuntas = hasil?.statusKeterangan === 'tuntas';
    const belumLengkap = hasil?.statusKeterangan === 'belum_lengkap';

    terapkanGayaSel(ws, r, 0, {
      fill: { patternType: 'solid', fgColor: { rgb: zebraBg } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_TIPIS,
    });
    terapkanGayaSel(ws, r, 1, {
      fill: { patternType: 'solid', fgColor: { rgb: zebraBg } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: BORDER_TIPIS,
    });
    terapkanGayaSel(ws, r, 2, {
      fill: { patternType: 'solid', fgColor: { rgb: zebraBg } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_TIPIS,
    });

    terapkanGayaRentang(ws, r, 3, r, 13, {
      fill: { patternType: 'solid', fgColor: { rgb: zebraBg } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_TIPIS,
    });

    terapkanGayaRentang(
      ws,
      r,
      14,
      r,
      24,
      {
        fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '451A03' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_KUNING,
      },
      '0'
    );
    terapkanGayaSel(
      ws,
      r,
      25,
      {
        fill: { patternType: 'solid', fgColor: { rgb: 'FEF9C3' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '451A03' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_KUNING,
      },
      '0.0'
    );

    terapkanGayaSel(
      ws,
      r,
      26,
      {
        fill: {
          patternType: 'solid',
          fgColor: { rgb: diBawahKKM ? 'FFE4E6' : 'FEF08A' },
        },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: true,
          color: { rgb: diBawahKKM ? 'BE123C' : '0F172A' },
        },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: BORDER_KUNING,
      },
      '0'
    );

    terapkanGayaSel(ws, r, 27, {
      fill: {
        patternType: 'solid',
        fgColor: {
          rgb: perluRemedial
            ? 'FFE4E6'
            : tuntas
            ? 'DCFCE7'
            : belumLengkap
            ? 'F1F5F9'
            : 'FEF9C3',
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
            : belumLengkap
            ? '475569'
            : '78350F',
        },
      },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: BORDER_KUNING,
    });
  });

  terapkanGayaRentang(ws, rowCatatanMetode, 0, rowCatatanMetode, colAkhir, {
    font: { name: 'Calibri', sz: 10, color: { rgb: '334155' } },
    alignment: { horizontal: 'left', vertical: 'center' },
  });
  if (rowCatatanBelumLengkap >= 0) {
    terapkanGayaRentang(
      ws,
      rowCatatanBelumLengkap,
      0,
      rowCatatanBelumLengkap,
      colAkhir,
      {
        font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '475569' } },
        alignment: { horizontal: 'left', vertical: 'center' },
      }
    );
  }

  ws['!cols'] = [
    { wch: 5 },
    { wch: 28 },
    { wch: 6 },
    ...Array(11).fill({ wch: 7.5 }),
    ...Array(11).fill({ wch: 7.5 }),
    { wch: 13 }, // Nilai Asli Total
    { wch: 11 }, // Nilai Rapor
    { wch: 16 }, // Keterangan
  ];

  ws['!rows'] = [
    { hpt: 28 },
    { hpt: 20 },
    { hpt: 10 },
    { hpt: 22 },
    { hpt: 19 },
    { hpt: 19 },
    { hpt: 19 },
    { hpt: 19 },
    { hpt: 19 },
    { hpt: 19 },
    { hpt: 10 },
    { hpt: 22 },
    { hpt: 22 },
    ...daftarSiswa.map(() => ({ hpt: 20 })),
    { hpt: 10 },
    { hpt: 19 },
    ...(rowCatatanBelumLengkap >= 0 ? [{ hpt: 19 }] : []),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Konversi Nilai Rapor');

  const sekarang = new Date();
  const yyyy = sekarang.getFullYear();
  const mm = String(sekarang.getMonth() + 1).padStart(2, '0');
  const dd = String(sekarang.getDate()).padStart(2, '0');
  const namaFile = `Konversi_Nilai_Rapor_${yyyy}-${mm}-${dd}.xlsx`;

  XLSX.writeFile(wb, namaFile);
  return namaFile;
}

function excelFirstDataColRange(firstRow: number, lastRow: number): string {
  return `${firstRow}:AB${lastRow}`;
}

export function unduhTemplateExcel(): string {
  const header = [
    'No',
    'Nama Siswa',
    'L/P',
    ...DAFTAR_LM.map((_, i) => `LM ${i + 1}`),
    'ASAS',
  ];

  const contohBaris = [
    [1, 'Ahmad Fauzi', 'L', 80, 85, '', '', '', '', '', '', '', '', 84],
    [2, 'Siti Rahmawati', 'P', 90, 88, '', '', '', '', '', '', '', '', 92],
    [3, 'Budi Santoso', 'L', '', '', '', '', '', '', '', '', '', '', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet([header, ...contohBaris]);

  terapkanGayaRentang(ws, 0, 0, 0, 2, {
    fill: { patternType: 'solid', fgColor: { rgb: '1E293B' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_HEADER_GELAP,
  });
  terapkanGayaRentang(ws, 0, 3, 0, 13, {
    fill: { patternType: 'solid', fgColor: { rgb: '3730A3' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: BORDER_HEADER_GELAP,
  });

  for (let r = 1; r <= 3; r++) {
    for (let c = 0; c <= 13; c++) {
      terapkanGayaSel(ws, r, c, {
        fill: {
          patternType: 'solid',
          fgColor: { rgb: r % 2 === 0 ? 'F8FAFC' : 'FFFFFF' },
        },
        font: { name: 'Calibri', sz: 10, color: { rgb: '0F172A' } },
        alignment: {
          horizontal: c === 1 ? 'left' : 'center',
          vertical: 'center',
        },
        border: BORDER_TIPIS,
      });
    }
  }

  ws['!cols'] = [
    { wch: 5 },
    { wch: 26 },
    { wch: 6 },
    ...Array(11).fill({ wch: 8 }),
  ];
  ws['!rows'] = [{ hpt: 22 }, { hpt: 20 }, { hpt: 20 }, { hpt: 20 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');

  const namaFile = 'Template_Tambah_Siswa.xlsx';
  XLSX.writeFile(wb, namaFile);
  return namaFile;
}
