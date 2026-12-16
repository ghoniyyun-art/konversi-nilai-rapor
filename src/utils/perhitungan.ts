import {
  DAFTAR_LM,
  DataSiswa,
  HasilSiswa,
  IdentitasRaporData,
  JUMLAH_BARIS_AWAL,
  KunciNilai,
  MetodeNilaiRapor,
  ModePembulatanBulat,
  PengaturanKonversiData,
  PengaturanPersentaseData,
  PengaturanPredikatData,
  RingkasanStatistikData,
  SiswaRemedialInfo,
  StatusKeteranganRapor,
} from '../types/rapor';

export const LABEL_METODE_RAPOR: Record<MetodeNilaiRapor, string> = {
  konversi_penuh: 'Konversi penuh',
  konversi_di_bawah_kkm: 'Konversi hanya yang di bawah KKM',
  tanpa_konversi: 'Tanpa konversi',
};

export const DESKRIPSI_METODE_RAPOR: Record<MetodeNilaiRapor, string> = {
  konversi_penuh:
    'Rumus: Nilai terendah di kelas = KKM. Nilai tertinggi di kelas = Nilai Tertinggi. Nilai lain naik proporsional.',
  konversi_di_bawah_kkm:
    'Nilai asli >= KKM dipakai apa adanya. Nilai asli di bawah KKM dikonversi proporsional mulai dari KKM berdasarkan nilai terendah & tertinggi kelas.',
  tanpa_konversi:
    'Nilai rapor dihitung langsung dari nilai asli sesuai bobot persentase tanpa konversi.',
};

export const LABEL_PEMBULATAN_BULAT: Record<ModePembulatanBulat, string> = {
  terdekat: 'Bilangan Bulat Terdekat',
  ke_atas: 'Bulat Ke Atas',
  ke_bawah: 'Bulat Ke Bawah',
};

export function bulatkanKeBilanganBulat(
  nilai: number,
  mode: ModePembulatanBulat = 'terdekat'
): number {
  if (!Number.isFinite(nilai)) return 0;
  let hasil: number;
  if (mode === 'ke_atas') {
    hasil = Math.ceil(nilai - 1e-9);
  } else if (mode === 'ke_bawah') {
    hasil = Math.floor(nilai + 1e-9);
  } else {
    hasil = Math.floor(nilai + 0.5 + 1e-9);
  }
  return Object.is(hasil, -0) ? 0 : hasil;
}

export function formatCatatanMetodeEkspor(
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData
): string {
  const metode = LABEL_METODE_RAPOR[konversiCfg.metodePerhitungan];
  const pembulatan =
    LABEL_PEMBULATAN_BULAT[konversiCfg.pembulatanKonversi ?? 'terdekat'];
  const teks = `Metode: ${metode} (per kolom kelas). KKM: ${konversiCfg.kkm}. Rentang konversi: ${konversiCfg.kkm}–${konversiCfg.nilaiTertinggi}. Pembulatan: ${pembulatan}. Bobot: LM ${formatAngkaId(
    persentase.lm,
    1
  )}%, ASLM ${formatAngkaId(persentase.aslm, 1)}%, ASAS ${formatAngkaId(
    persentase.asas,
    1
  )}%.`;
  return konversiCfg.anggapKosongNol
    ? `${teks} Catatan: nilai kosong dianggap 0.`
    : teks;
}

export function formatTeksKeterangan(status: StatusKeteranganRapor): string {
  switch (status) {
    case 'perlu_remedial':
      return 'Perlu Remedial';
    case 'tuntas':
      return 'Tuntas';
    case 'belum_lengkap':
      return 'Belum lengkap';
    default:
      return '-';
  }
}

export function formatTanggalIndonesia(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function buatDefaultIdentitasRapor(): IdentitasRaporData {
  return {
    namaSekolah: '',
    mataPelajaran: '',
    kelas: '',
    semester: 'Ganjil',
    tahunPelajaran: '',
    namaGuru: '',
    nipGuru: '',
    namaKepalaSekolah: '',
    nipKepalaSekolah: '',
    tempatTtd: '',
    tanggalTtd: formatTanggalIndonesia(),
  };
}

export function hitungPredikat(
  nilaiRapor: number | null,
  kkm: number,
  predikat: PengaturanPredikatData
): 'A' | 'B' | 'C' | 'D' | '-' {
  if (nilaiRapor === null || !Number.isFinite(nilaiRapor)) return '-';
  if (nilaiRapor >= predikat.batasA) return 'A';
  if (nilaiRapor >= predikat.batasB) return 'B';
  if (nilaiRapor >= kkm) return 'C';
  return 'D';
}

export function apakahBarisSiswaKosong(siswa: DataSiswa): boolean {
  if (siswa.nama.trim() !== '') return false;
  return Object.values(siswa.nilai).every((v) => v.trim() === '');
}

function bersihkanNamaFile(teks: string): string {
  return teks
    .replace(/\//g, '-')
    .replace(/[\\:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buatNamaFileEkspor(
  identitas: IdentitasRaporData,
  ekstensi: 'xlsx' | 'pdf' | 'csv'
): string {
  const mapel = bersihkanNamaFile(identitas.mataPelajaran);
  const kelas = bersihkanNamaFile(identitas.kelas);
  const tahun = bersihkanNamaFile(identitas.tahunPelajaran);
  const sekolah = bersihkanNamaFile(identitas.namaSekolah);

  if (!mapel && !kelas && !tahun && !sekolah) {
    return `Nilai Rapor.${ekstensi}`;
  }

  const bagian = [
    'Nilai Rapor',
    mapel,
    kelas,
    mapel || kelas || tahun ? identitas.semester : '',
    tahun,
  ].filter(Boolean);

  return `${bagian.join(' ')}.${ekstensi}`;
}

export const SEMUA_KUNCI_NILAI: KunciNilai[] = [...DAFTAR_LM, 'aslm', 'asas'];

export function buatNilaiKosong(): Record<KunciNilai, string> {
  return {
    lm1: '',
    lm2: '',
    lm3: '',
    lm4: '',
    lm5: '',
    lm6: '',
    lm7: '',
    lm8: '',
    lm9: '',
    lm10: '',
    aslm: '',
    asas: '',
  };
}

export function buatSiswaBaru(index?: number): DataSiswa {
  const uniquePart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return {
    id: `siswa-${index ?? 0}-${uniquePart}`,
    nama: '',
    lp: '',
    nilai: buatNilaiKosong(),
  };
}

export function buatDaftarSiswaAwal(jumlah: number = JUMLAH_BARIS_AWAL): DataSiswa[] {
  return Array.from({ length: jumlah }, (_, idx) => buatSiswaBaru(idx + 1));
}

/**
 * Mengurai teks input nilai (mendukung koma maupun titik desimal).
 * Mengembalikan null jika kosong atau tidak valid.
 */
export function parseNilaiInput(raw: string): {
  kosong: boolean;
  valid: boolean;
  angka: number | null;
} {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-') {
    return { kosong: true, valid: true, angka: null };
  }

  const normalized = trimmed.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { kosong: false, valid: false, angka: null };
  }

  const angka = Number(normalized);
  if (!Number.isFinite(angka) || angka < 0 || angka > 100) {
    return { kosong: false, valid: false, angka: Number.isFinite(angka) ? angka : null };
  }

  return { kosong: false, valid: true, angka };
}

/**
 * Membersihkan input saat blur: jika di luar rentang 0-100, batasi otomatis ke 0..100.
 * Format koma desimal Indonesia.
 */
export function normalisasiNilaiPadaBlur(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  const normalized = trimmed.replace(',', '.');
  const angka = Number(normalized);
  if (!Number.isFinite(angka)) {
    return '';
  }
  const clamped = Math.min(100, Math.max(0, angka));
  const rounded = Math.round(clamped * 100) / 100;
  return String(rounded).replace('.', ',');
}

export interface RentangKolomNilai {
  minAsli: number;
  maxAsli: number;
}

export type PetaRentangKolom = Record<KunciNilai, RentangKolomNilai | null>;

/**
 * Menghitung MinAsli dan MaxAsli untuk setiap kolom nilai (LM1..LM10, ASLM, ASAS)
 * secara terpisah berdasarkan nilai yang diinput seluruh siswa pada kolom tersebut.
 */
export function hitungRentangKolomKelas(
  daftarSiswa: DataSiswa[],
  anggapKosongNol: boolean = false
): PetaRentangKolom {
  const minMap = {} as Record<KunciNilai, number>;
  const maxMap = {} as Record<KunciNilai, number>;
  const hasMap = {} as Record<KunciNilai, boolean>;

  for (const k of SEMUA_KUNCI_NILAI) {
    minMap[k] = Infinity;
    maxMap[k] = -Infinity;
    hasMap[k] = false;
  }

  for (const siswa of daftarSiswa) {
    const parsedBaris = {} as Record<KunciNilai, number | null>;
    let adaNilaiBaris = false;

    for (const k of SEMUA_KUNCI_NILAI) {
      const parsed = parseNilaiInput(siswa.nilai[k] ?? '');
      if (!parsed.kosong && parsed.angka !== null) {
        const clamped = Math.min(100, Math.max(0, parsed.angka));
        parsedBaris[k] = clamped;
        adaNilaiBaris = true;
        hasMap[k] = true;
        if (clamped < minMap[k]) minMap[k] = clamped;
        if (clamped > maxMap[k]) maxMap[k] = clamped;
      } else {
        parsedBaris[k] = null;
      }
    }

    const memilikiData = siswa.nama.trim() !== '' || adaNilaiBaris;
    if (anggapKosongNol && memilikiData) {
      for (const k of ['aslm', 'asas'] as const) {
        if (parsedBaris[k] === null) {
          hasMap[k] = true;
          if (0 < minMap[k]) minMap[k] = 0;
          if (0 > maxMap[k]) maxMap[k] = 0;
        }
      }
    }
  }

  const peta = {} as PetaRentangKolom;
  for (const k of SEMUA_KUNCI_NILAI) {
    peta[k] = hasMap[k]
      ? { minAsli: minMap[k], maxAsli: maxMap[k] }
      : null;
  }
  return peta;
}

/**
 * Rumus konversi berbasis nilai terendah & tertinggi kelas per kolom:
 * Nilai Konversi = KKM + ((Nilai Asli - MinAsli) / (MaxAsli - MinAsli)) * (Nilai Tertinggi - KKM)
 * Jika MaxAsli === MinAsli, hasilnya = KKM.
 */
export function konversiSatuNilai(
  nilaiAsli: number,
  minAsli: number,
  maxAsli: number,
  kkm: number,
  nilaiTertinggi: number,
  metode: MetodeNilaiRapor = 'konversi_penuh'
): number {
  const amanAsli = Number.isFinite(nilaiAsli) ? nilaiAsli : 0;
  if (metode === 'tanpa_konversi') {
    return amanAsli;
  }
  if (metode === 'konversi_di_bawah_kkm' && amanAsli + 1e-9 >= kkm) {
    return amanAsli;
  }

  const rentangAsli = maxAsli - minAsli;
  if (!Number.isFinite(rentangAsli) || rentangAsli <= 1e-9) {
    return kkm;
  }

  const hasil =
    kkm + ((amanAsli - minAsli) / rentangAsli) * (nilaiTertinggi - kkm);
  return Number.isFinite(hasil) ? hasil : kkm;
}

export function formatAngkaId(
  nilai: number | null | undefined,
  maksimalDesimal: number = 1
): string {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) {
    return '-';
  }
  const faktor = Math.pow(10, maksimalDesimal);
  const dibulatkan = Math.round((nilai + 1e-9) * faktor) / faktor;
  const bersih = Object.is(dibulatkan, -0) ? 0 : dibulatkan;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maksimalDesimal,
  }).format(bersih);
}

export function hitungHasilSiswa(
  siswa: DataSiswa,
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData,
  rentangKolom?: PetaRentangKolom
): HasilSiswa {
  const persenLM = Number.isFinite(persentase.lm) ? persentase.lm : 0;
  const persenASLM = Number.isFinite(persentase.aslm) ? persentase.aslm : 0;
  const persenASAS = Number.isFinite(persentase.asas) ? persentase.asas : 0;

  const kkm = Number.isFinite(konversiCfg.kkm) ? konversiCfg.kkm : 70;
  const nilaiTertinggi = Number.isFinite(konversiCfg.nilaiTertinggi)
    ? konversiCfg.nilaiTertinggi
    : 90;
  const metode = konversiCfg.metodePerhitungan ?? 'konversi_penuh';
  const pembulatan = konversiCfg.pembulatanKonversi ?? 'terdekat';
  const anggapKosongNol = Boolean(konversiCfg.anggapKosongNol);

  let adaNilaiTerisi = false;
  let adaNilaiTidakValid = false;

  const parsedMap = {} as Record<KunciNilai, number | null>;
  for (const kunci of SEMUA_KUNCI_NILAI) {
    const parsed = parseNilaiInput(siswa.nilai[kunci] ?? '');
    if (!parsed.kosong) {
      adaNilaiTerisi = true;
    }
    if (!parsed.valid) {
      adaNilaiTidakValid = true;
    }
    if (parsed.angka !== null) {
      parsedMap[kunci] = Math.min(100, Math.max(0, parsed.angka));
    } else {
      parsedMap[kunci] = null;
    }
  }

  const memilikiData = siswa.nama.trim() !== '' || adaNilaiTerisi;

  const hasilKonversiKosong: Record<KunciNilai, number | null> = {
    lm1: null,
    lm2: null,
    lm3: null,
    lm4: null,
    lm5: null,
    lm6: null,
    lm7: null,
    lm8: null,
    lm9: null,
    lm10: null,
    aslm: null,
    asas: null,
  };

  if (!memilikiData) {
    return {
      memilikiData: false,
      memilikiNilai: false,
      belumLengkap: false,
      statusKeterangan: 'kosong',
      rataRataLMAsli: null,
      nilaiAsliTotal: null,
      konversi: hasilKonversiKosong,
      rataRataLMKonversi: null,
      nilaiRapor: null,
      diBawahKKM: false,
      perluRemedial: false,
      adaNilaiTidakValid,
    };
  }

  const konversiKolomDanBulatkan = (kunci: KunciNilai, val: number) => {
    const rentang = rentangKolom?.[kunci];
    const minAsli = rentang ? rentang.minAsli : val;
    const maxAsli = rentang ? rentang.maxAsli : val;
    return bulatkanKeBilanganBulat(
      konversiSatuNilai(val, minAsli, maxAsli, kkm, nilaiTertinggi, metode),
      pembulatan
    );
  };

  // Kumpulkan LM yang terisi (LM kosong tidak ikut rata-rata LM)
  const lmTerisi: number[] = [];
  const konversi: Record<KunciNilai, number | null> = { ...hasilKonversiKosong };
  const lmKonversiTerisi: number[] = [];

  for (const kLM of DAFTAR_LM) {
    const val = parsedMap[kLM];
    if (val !== null) {
      lmTerisi.push(val);
      const kVal = konversiKolomDanBulatkan(kLM, val);
      konversi[kLM] = kVal;
      lmKonversiTerisi.push(kVal);
    }
  }

  if (parsedMap.aslm !== null) {
    konversi.aslm = konversiKolomDanBulatkan('aslm', parsedMap.aslm);
  } else if (anggapKosongNol) {
    konversi.aslm = konversiKolomDanBulatkan('aslm', 0);
  }

  if (parsedMap.asas !== null) {
    konversi.asas = konversiKolomDanBulatkan('asas', parsedMap.asas);
  } else if (anggapKosongNol) {
    konversi.asas = konversiKolomDanBulatkan('asas', 0);
  }

  const lengkapSecaraKomponen =
    lmTerisi.length > 0 && parsedMap.aslm !== null && parsedMap.asas !== null;

  // Jika checkbox "Anggap nilai kosong = 0" mati dan ada komponen wajib yang kosong -> Belum lengkap
  if (!anggapKosongNol && !lengkapSecaraKomponen) {
    const rataLMAsliParsial =
      lmTerisi.length > 0
        ? lmTerisi.reduce((acc, v) => acc + v, 0) / lmTerisi.length
        : null;
    const rataLMKonvParsial =
      lmKonversiTerisi.length > 0
        ? lmKonversiTerisi.reduce((acc, v) => acc + v, 0) / lmKonversiTerisi.length
        : null;

    return {
      memilikiData: true,
      memilikiNilai: adaNilaiTerisi,
      belumLengkap: true,
      statusKeterangan: 'belum_lengkap',
      rataRataLMAsli: rataLMAsliParsial,
      nilaiAsliTotal: null,
      konversi,
      rataRataLMKonversi: rataLMKonvParsial,
      nilaiRapor: null,
      diBawahKKM: false,
      perluRemedial: false,
      adaNilaiTidakValid,
    };
  }

  const rataRataLMAsli =
    lmTerisi.length > 0
      ? lmTerisi.reduce((acc, v) => acc + v, 0) / lmTerisi.length
      : 0;
  const nilaiASLM = parsedMap.aslm ?? 0;
  const nilaiASAS = parsedMap.asas ?? 0;

  const nilaiAsliTotal =
    (rataRataLMAsli * persenLM +
      nilaiASLM * persenASLM +
      nilaiASAS * persenASAS) /
    100;

  const nilaiKonvNol = metode === 'tanpa_konversi' ? 0 : bulatkanKeBilanganBulat(kkm, pembulatan);
  const rataRataLMKonversi =
    lmKonversiTerisi.length > 0
      ? lmKonversiTerisi.reduce((acc, v) => acc + v, 0) / lmKonversiTerisi.length
      : nilaiKonvNol;

  const aslmKonversi =
    konversi.aslm !== null ? konversi.aslm : nilaiKonvNol;
  const asasKonversi =
    konversi.asas !== null ? konversi.asas : nilaiKonvNol;

  const nilaiRaporMentah =
    (rataRataLMKonversi * persenLM +
      aslmKonversi * persenASLM +
      asasKonversi * persenASAS) /
    100;

  // Hasil akhir Nilai Rapor selalu bilangan bulat tanpa desimal
  const nilaiRapor = bulatkanKeBilanganBulat(nilaiRaporMentah, pembulatan);

  // Penentuan keterangan remedial selalu memakai Nilai Asli Total vs KKM
  const perluRemedial = nilaiAsliTotal + 1e-9 < kkm;
  const statusKeterangan: StatusKeteranganRapor = perluRemedial
    ? 'perlu_remedial'
    : 'tuntas';

  return {
    memilikiData: true,
    memilikiNilai: true,
    belumLengkap: false,
    statusKeterangan,
    rataRataLMAsli,
    nilaiAsliTotal,
    konversi,
    rataRataLMKonversi,
    nilaiRapor,
    diBawahKKM: nilaiRapor < kkm,
    perluRemedial,
    adaNilaiTidakValid,
  };
}

export function hitungSemuaHasilSiswa(
  daftarSiswa: DataSiswa[],
  persentase: PengaturanPersentaseData,
  konversiCfg: PengaturanKonversiData
): HasilSiswa[] {
  const rentangKolom = hitungRentangKolomKelas(
    daftarSiswa,
    Boolean(konversiCfg.anggapKosongNol)
  );
  return daftarSiswa.map((siswa) =>
    hitungHasilSiswa(siswa, persentase, konversiCfg, rentangKolom)
  );
}

export function hitungRingkasanStatistik(
  daftarHasil: HasilSiswa[],
  daftarSiswa?: DataSiswa[]
): RingkasanStatistikData {
  let tertinggi = -Infinity;
  let terendah = Infinity;
  let totalRapor = 0;
  let totalAsli = 0;
  let jumlahDinilai = 0;
  let diBawahKKM = 0;
  let perluRemedial = 0;
  let belumLengkap = 0;
  const daftarSiswaRemedial: SiswaRemedialInfo[] = [];

  daftarHasil.forEach((h, idx) => {
    if (h.belumLengkap) {
      belumLengkap += 1;
      return;
    }

    if (
      h.memilikiData &&
      !h.belumLengkap &&
      h.nilaiRapor !== null &&
      h.nilaiAsliTotal !== null
    ) {
      jumlahDinilai += 1;
      if (h.nilaiRapor > tertinggi) tertinggi = h.nilaiRapor;
      if (h.nilaiRapor < terendah) terendah = h.nilaiRapor;
      totalRapor += h.nilaiRapor;
      totalAsli += h.nilaiAsliTotal;
      if (h.diBawahKKM) diBawahKKM += 1;
      if (h.perluRemedial) {
        perluRemedial += 1;
        const siswa = daftarSiswa?.[idx];
        daftarSiswaRemedial.push({
          id: siswa?.id ?? `rem-${idx}`,
          nomor: idx + 1,
          nama: siswa?.nama.trim() || `Siswa ${idx + 1}`,
          nilaiAsliTotal: h.nilaiAsliTotal,
          nilaiRapor: h.nilaiRapor,
        });
      }
    }
  });

  if (jumlahDinilai === 0) {
    return {
      nilaiTertinggi: null,
      nilaiTerendah: null,
      rataRataKelas: null,
      rataRataNilaiAsliKelas: null,
      jumlahSiswaDinilai: 0,
      jumlahTotalBaris: daftarHasil.length,
      jumlahDiBawahKKM: 0,
      jumlahPerluRemedial: 0,
      jumlahBelumLengkap: belumLengkap,
      daftarSiswaRemedial: [],
    };
  }

  return {
    nilaiTertinggi: tertinggi,
    nilaiTerendah: terendah,
    rataRataKelas: totalRapor / jumlahDinilai,
    rataRataNilaiAsliKelas: totalAsli / jumlahDinilai,
    jumlahSiswaDinilai: jumlahDinilai,
    jumlahTotalBaris: daftarHasil.length,
    jumlahDiBawahKKM: diBawahKKM,
    jumlahPerluRemedial: perluRemedial,
    jumlahBelumLengkap: belumLengkap,
    daftarSiswaRemedial,
  };
}
