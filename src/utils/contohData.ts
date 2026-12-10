import { DataSiswa } from '../types/rapor';
import { buatNilaiKosong, buatSiswaBaru } from './perhitungan';

interface ContohItem {
  nama: string;
  lp: 'L' | 'P';
  nilai: Partial<Record<keyof DataSiswa['nilai'], string>>;
}

const DATA_CONTOH: ContohItem[] = [
  {
    nama: 'Ahmad Fauzi (Contoh Rumus 60 → 82)',
    lp: 'L',
    nilai: { lm1: '60', aslm: '60', asas: '60' },
  },
  {
    nama: 'Siti Rahmawati',
    lp: 'P',
    nilai: { lm1: '88', lm2: '92', lm3: '85', lm4: '90', aslm: '89', asas: '91' },
  },
  {
    nama: 'Budi Santoso',
    lp: 'L',
    nilai: { lm1: '75', lm2: '80', lm3: '78', aslm: '76', asas: '82' },
  },
  {
    nama: 'Dewi Lestari',
    lp: 'P',
    nilai: { lm1: '62,5', lm2: '62,5', aslm: '62,5', asas: '62,5' },
  },
  {
    nama: 'Rizky Pratama',
    lp: 'L',
    nilai: { lm1: '95', lm2: '90', lm3: '94', lm4: '96', lm5: '92', aslm: '94', asas: '95' },
  },
  {
    nama: 'Nurul Hidayah',
    lp: 'P',
    nilai: { lm1: '70', lm2: '72', lm3: '68', aslm: '74', asas: '75' },
  },
  {
    nama: 'Dimas Saputra',
    lp: 'L',
    nilai: { lm1: '40', lm2: '45', aslm: '35', asas: '42' },
  },
  {
    nama: 'Putri Maharani',
    lp: 'P',
    nilai: { lm1: '82', lm2: '84', lm3: '80', lm4: '86', aslm: '83', asas: '85' },
  },
  {
    nama: 'Fajar Nugroho',
    lp: 'L',
    nilai: { lm1: '55', lm2: '50', lm3: '58', aslm: '52', asas: '48' },
  },
  {
    nama: 'Aulia Azzahra',
    lp: 'P',
    nilai: { lm1: '78', lm2: '82', lm3: '85', lm4: '80', lm5: '84', aslm: '81', asas: '86' },
  },
  {
    nama: 'Bagas Kurniawan',
    lp: 'L',
    nilai: { lm1: '65', lm2: '70', lm3: '68', aslm: '66', asas: '72' },
  },
  {
    nama: 'Nadia Permata',
    lp: 'P',
    nilai: { lm1: '90', lm2: '88', lm3: '91', aslm: '87', asas: '92' },
  },
  {
    nama: 'Raka Pratama (Belum Lengkap)',
    lp: 'L',
    nilai: { lm1: '80', lm2: '84', aslm: '82' },
  },
];

export function buatDataContoh(jumlahBarisTarget: number): DataSiswa[] {
  const totalBaris = Math.max(jumlahBarisTarget, DATA_CONTOH.length);
  return Array.from({ length: totalBaris }, (_, idx) => {
    const template = DATA_CONTOH[idx];
    const dasar = buatSiswaBaru(idx + 1);
    if (!template) {
      return dasar;
    }
    return {
      ...dasar,
      nama: template.nama,
      lp: template.lp,
      nilai: {
        ...buatNilaiKosong(),
        ...template.nilai,
      },
    };
  });
}
