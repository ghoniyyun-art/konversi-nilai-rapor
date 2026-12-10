import * as XLSX from 'xlsx';
import { DAFTAR_LM, DataSiswa, JenisKelamin, KunciNilai } from '../types/rapor';
import {
  buatNilaiKosong,
  buatSiswaBaru,
  normalisasiNilaiPadaBlur,
} from './perhitungan';

export interface HasilBacaExcel {
  namaSheetTersedia: string[];
  sheetAktif: string;
  siswaTerdeteksi: DataSiswa[];
  adaKolomNilai: boolean;
  pesanInfo: string;
}

function normalisasiHeader(teks: unknown): string {
  return String(teks ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_.-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function normalisasiLP(val: unknown): JenisKelamin {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'L' || s === 'LAKI' || s === 'LAKI-LAKI' || s === 'LK' || s === 'M') {
    return 'L';
  }
  if (s === 'P' || s === 'PEREMPUAN' || s === 'PR' || s === 'WANITA' || s === 'F') {
    return 'P';
  }
  return '';
}

function normalisasiNilaiSel(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '';
    const clamped = Math.min(100, Math.max(0, val));
    const rounded = Math.round(clamped * 100) / 100;
    return String(rounded).replace('.', ',');
  }
  const s = String(val).trim();
  if (s === '' || s === '-') return '';
  return normalisasiNilaiPadaBlur(s);
}

type PetaKolom = Partial<Record<'no' | 'nama' | 'lp' | KunciNilai, number>>;

function deteksiKolomDariBarisHeader(baris: unknown[]): PetaKolom {
  const peta: PetaKolom = {};

  baris.forEach((sel, idx) => {
    const h = normalisasiHeader(sel);
    if (!h) return;

    if (peta.no === undefined && (h === 'no' || h === 'nomor' || h === 'no urut' || h === '#')) {
      peta.no = idx;
      return;
    }

    if (
      peta.nama === undefined &&
      (h === 'nama' ||
        h === 'nama siswa' ||
        h === 'nama lengkap' ||
        h === 'peserta didik' ||
        h === 'nama peserta didik' ||
        h.includes('nama siswa'))
    ) {
      peta.nama = idx;
      return;
    }

    if (
      peta.lp === undefined &&
      (h === 'l/p' ||
        h === 'l / p' ||
        h === 'lp' ||
        h === 'jk' ||
        h === 'jenis kelamin' ||
        h === 'kelamin')
    ) {
      peta.lp = idx;
      return;
    }

    // Deteksi LM 1..10 (hindari menangkap kolom konversi jika file berasal dari ekspor aplikasi ini)
    for (let i = 0; i < DAFTAR_LM.length; i++) {
      const num = i + 1;
      const kLM = DAFTAR_LM[i];
      if (
        peta[kLM] === undefined &&
        (h === `lm ${num}` || h === `lm${num}` || h === `nilai lm ${num}`)
      ) {
        peta[kLM] = idx;
        return;
      }
    }

    if (peta.aslm === undefined && (h === 'aslm' || h === 'uts' || h === 'sumatif tengah semester')) {
      peta.aslm = idx;
      return;
    }

    if (peta.asas === undefined && (h === 'asas' || h === 'uas' || h === 'sumatif akhir semester')) {
      peta.asas = idx;
      return;
    }
  });

  return peta;
}

export function bacaWorkbookExcel(
  buffer: ArrayBuffer,
  namaSheetPilihan?: string
): HasilBacaExcel {
  const wb = XLSX.read(buffer, { type: 'array' });
  const namaSheetTersedia = wb.SheetNames;

  if (namaSheetTersedia.length === 0) {
    throw new Error('File Excel tidak memiliki lembar kerja (sheet).');
  }

  const sheetAktif =
    namaSheetPilihan && namaSheetTersedia.includes(namaSheetPilihan)
      ? namaSheetPilihan
      : namaSheetTersedia[0];

  const ws = wb.Sheets[sheetAktif];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rows.length === 0) {
    throw new Error('Lembar kerja Excel kosong.');
  }

  // Cari baris header terbaik di 20 baris pertama
  let indeksHeader = -1;
  let petaTerbaik: PetaKolom = {};
  let skorTerbaik = 0;

  const batasCek = Math.min(rows.length, 20);
  for (let r = 0; r < batasCek; r++) {
    const kandidat = deteksiKolomDariBarisHeader(rows[r] ?? []);
    const jumlahCocok = Object.keys(kandidat).length;
    if (kandidat.nama !== undefined && jumlahCocok > skorTerbaik) {
      skorTerbaik = jumlahCocok;
      indeksHeader = r;
      petaTerbaik = kandidat;
    }
  }

  let barisMulai = 0;
  let peta: PetaKolom = petaTerbaik;

  if (indeksHeader >= 0) {
    barisMulai = indeksHeader + 1;
  } else {
    // Fallback jika file Excel tanpa baris header:
    // Cek apakah kolom 0 berupa angka urut (1, 2, 3...) dan kolom 1 berupa nama
    const sampel = rows[0] ?? [];
    const col0Str = String(sampel[0] ?? '').trim();
    const col0Angka = /^\d+$/.test(col0Str);
    if (col0Angka && sampel.length >= 2) {
      peta = { no: 0, nama: 1, lp: sampel.length >= 3 ? 2 : undefined };
    } else {
      peta = { nama: 0, lp: sampel.length >= 2 ? 1 : undefined };
    }
    barisMulai = 0;
  }

  const adaKolomNilai = [...DAFTAR_LM, 'aslm', 'asas'].some(
    (k) => peta[k as KunciNilai] !== undefined
  );

  const siswaTerdeteksi: DataSiswa[] = [];

  for (let r = barisMulai; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const namaRaw = peta.nama !== undefined ? String(row[peta.nama] ?? '').trim() : '';

    // Lewati baris yang namanya kosong dan tidak punya nilai apapun
    const nilaiObj = buatNilaiKosong();
    let adaNilaiBaris = false;
    for (const k of [...DAFTAR_LM, 'aslm', 'asas'] as KunciNilai[]) {
      const colIdx = peta[k];
      if (colIdx !== undefined) {
        const v = normalisasiNilaiSel(row[colIdx]);
        if (v !== '') {
          nilaiObj[k] = v;
          adaNilaiBaris = true;
        }
      }
    }

    if (!namaRaw && !adaNilaiBaris) {
      continue;
    }

    // Hindari memasukkan baris sub-header seperti "Nama Siswa" jika terulang
    if (normalisasiHeader(namaRaw) === 'nama siswa' || normalisasiHeader(namaRaw) === 'nama') {
      continue;
    }

    const lp = peta.lp !== undefined ? normalisasiLP(row[peta.lp]) : '';
    const siswa = buatSiswaBaru(siswaTerdeteksi.length + 1);
    siswa.nama = namaRaw;
    siswa.lp = lp;
    siswa.nilai = nilaiObj;

    siswaTerdeteksi.push(siswa);
  }

  if (siswaTerdeteksi.length === 0) {
    throw new Error(
      'Tidak ditemukan data siswa yang valid. Pastikan terdapat kolom "Nama" atau "Nama Siswa".'
    );
  }

  const pesanInfo =
    indeksHeader >= 0
      ? `Terdeteksi ${siswaTerdeteksi.length} siswa (${adaKolomNilai ? 'identitas + nilai' : 'identitas siswa'})`
      : `Terdeteksi ${siswaTerdeteksi.length} siswa (tanpa header, kolom otomatis)`;

  return {
    namaSheetTersedia,
    sheetAktif,
    siswaTerdeteksi,
    adaKolomNilai,
    pesanInfo,
  };
}
