export type JenisKelamin = '' | 'L' | 'P';
export type SemesterRapor = 'Ganjil' | 'Genap';
export type FormatDokumenRapor = 'ringkas' | 'lengkap';
export type UkuranKertasRapor = 'A4' | 'F4';

export type MetodeNilaiRapor =
  | 'konversi_penuh'
  | 'konversi_di_bawah_kkm'
  | 'tanpa_konversi';

export type ModePembulatanBulat = 'terdekat' | 'ke_atas' | 'ke_bawah';

export type StatusKeteranganRapor =
  | 'kosong'
  | 'belum_lengkap'
  | 'perlu_remedial'
  | 'tuntas';

export const DAFTAR_LM = [
  'lm1',
  'lm2',
  'lm3',
  'lm4',
  'lm5',
  'lm6',
  'lm7',
  'lm8',
  'lm9',
  'lm10',
] as const;

export type KunciLM = (typeof DAFTAR_LM)[number];
export type KunciNilai = KunciLM | 'aslm' | 'asas';
export type KunciKolomEditable = 'nama' | 'lp' | KunciNilai;

export interface PengaturanPersentaseData {
  lm: number;
  aslm: number;
  asas: number;
}

export interface PengaturanKonversiData {
  kkm: number;
  nilaiTertinggi: number;
  pembulatanKonversi: ModePembulatanBulat;
  metodePerhitungan: MetodeNilaiRapor;
  anggapKosongNol: boolean;
}

export interface IdentitasRaporData {
  namaSekolah: string;
  mataPelajaran: string;
  kelas: string;
  semester: SemesterRapor;
  tahunPelajaran: string;
  namaGuru: string;
  nipGuru: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  tempatTtd: string;
  tanggalTtd: string;
}

export interface PengaturanPredikatData {
  tampilkanPredikat: boolean;
  batasA: number;
  batasB: number;
}

export interface OpsiEksporDokumen {
  formatIsi: FormatDokumenRapor;
  sertakanAsliDanKeterangan: boolean;
  ukuranKertas: UkuranKertasRapor;
  predikat: PengaturanPredikatData;
}

export interface DataSiswa {
  id: string;
  nama: string;
  lp: JenisKelamin;
  nilai: Record<KunciNilai, string>;
}

export interface HasilSiswa {
  memilikiData: boolean;
  memilikiNilai: boolean;
  belumLengkap: boolean;
  statusKeterangan: StatusKeteranganRapor;
  rataRataLMAsli: number | null;
  nilaiAsliTotal: number | null;
  konversi: Record<KunciNilai, number | null>;
  rataRataLMKonversi: number | null;
  nilaiRapor: number | null;
  diBawahKKM: boolean;
  perluRemedial: boolean;
  adaNilaiTidakValid: boolean;
}

export interface SiswaRemedialInfo {
  id: string;
  nomor: number;
  nama: string;
  nilaiAsliTotal: number;
  nilaiRapor: number | null;
}

export interface RingkasanStatistikData {
  nilaiTertinggi: number | null;
  nilaiTerendah: number | null;
  rataRataKelas: number | null;
  rataRataNilaiAsliKelas: number | null;
  jumlahSiswaDinilai: number;
  jumlahTotalBaris: number;
  jumlahDiBawahKKM: number;
  jumlahPerluRemedial: number;
  jumlahBelumLengkap: number;
  daftarSiswaRemedial: SiswaRemedialInfo[];
}

export const DEFAULT_PERSENTASE: PengaturanPersentaseData = {
  lm: 40,
  aslm: 30,
  asas: 30,
};

export const DEFAULT_KONVERSI: PengaturanKonversiData = {
  kkm: 70,
  nilaiTertinggi: 90,
  pembulatanKonversi: 'terdekat',
  metodePerhitungan: 'konversi_penuh',
  anggapKosongNol: false,
};

export const DEFAULT_PREDIKAT: PengaturanPredikatData = {
  tampilkanPredikat: false,
  batasA: 90,
  batasB: 80,
};

export const JUMLAH_BARIS_AWAL = 30;
