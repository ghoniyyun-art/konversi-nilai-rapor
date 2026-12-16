import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Info, X } from 'lucide-react';
import { DialogImporExcel, ModeImporExcel } from './components/DialogImporExcel';
import {
  DialogHapusSiswa,
  DialogIsiContoh,
  DialogKurangiBaris,
  DialogReset,
} from './components/DialogKonfirmasi';
import { DialogUnduhCetak } from './components/DialogUnduhCetak';
import { DokumenCetak } from './components/DokumenCetak';
import { IdentitasRapor } from './components/IdentitasRapor';
import { PengaturanKonversi } from './components/PengaturanKonversi';
import { PengaturanPersentase } from './components/PengaturanPersentase';
import { RingkasanStatistik } from './components/RingkasanStatistik';
import { TabelNilai } from './components/TabelNilai';
import { Toolbar } from './components/Toolbar';
import {
  DAFTAR_LM,
  DEFAULT_KONVERSI,
  DEFAULT_PERSENTASE,
  DEFAULT_PREDIKAT,
  DataSiswa,
  IdentitasRaporData,
  JUMLAH_BARIS_AWAL,
  JenisKelamin,
  KunciKolomEditable,
  KunciNilai,
  OpsiEksporDokumen,
  PengaturanKonversiData,
  PengaturanPersentaseData,
} from './types/rapor';
import { buatDataContoh } from './utils/contohData';
import {
  eksporDokumenCSV,
  eksporDokumenExcel,
  eksporDokumenPDF,
} from './utils/eksporDokumen';
import { eksporKeExcel } from './utils/eksporExcel';
import {
  buatDaftarSiswaAwal,
  buatDefaultIdentitasRapor,
  buatNilaiKosong,
  buatSiswaBaru,
  hitungRingkasanStatistik,
  hitungSemuaHasilSiswa,
  normalisasiNilaiPadaBlur,
} from './utils/perhitungan';

const STORAGE_KEY = 'konversi_nilai_rapor_state_v1';

const KOLOM_EDITABLE: KunciKolomEditable[] = [
  'nama',
  'lp',
  ...DAFTAR_LM,
  'asas',
];

const DEFAULT_OPSI_EKSPOR: OpsiEksporDokumen = {
  formatIsi: 'ringkas',
  sertakanAsliDanKeterangan: false,
  ukuranKertas: 'A4',
  predikat: { ...DEFAULT_PREDIKAT },
};

interface DataTersimpan {
  persentase: PengaturanPersentaseData;
  konversi: PengaturanKonversiData;
  daftarSiswa: DataSiswa[];
  identitas: IdentitasRaporData;
  opsiEkspor: OpsiEksporDokumen;
}

function apakahSiswaTerisi(siswa: DataSiswa): boolean {
  if (siswa.nama.trim() !== '' || siswa.lp !== '') return true;
  return Object.values(siswa.nilai).some((v) => v.trim() !== '');
}

function muatDataAwal(): DataTersimpan {
  const defaultIdentitas = buatDefaultIdentitasRapor();
  const defaultOpsi: OpsiEksporDokumen = {
    formatIsi: DEFAULT_OPSI_EKSPOR.formatIsi,
    sertakanAsliDanKeterangan: DEFAULT_OPSI_EKSPOR.sertakanAsliDanKeterangan,
    ukuranKertas: DEFAULT_OPSI_EKSPOR.ukuranKertas,
    predikat: { ...DEFAULT_PREDIKAT },
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        persentase: { ...DEFAULT_PERSENTASE },
        konversi: { ...DEFAULT_KONVERSI },
        daftarSiswa: buatDaftarSiswaAwal(JUMLAH_BARIS_AWAL),
        identitas: defaultIdentitas,
        opsiEkspor: defaultOpsi,
      };
    }
    const parsed = JSON.parse(raw) as Partial<DataTersimpan>;

    const rawPersen = parsed.persentase as
      | (Partial<PengaturanPersentaseData> & { aslm?: number })
      | undefined;
    let lmPersen =
      typeof rawPersen?.lm === 'number' && Number.isFinite(rawPersen.lm)
        ? rawPersen.lm
        : DEFAULT_PERSENTASE.lm;
    let asasPersen =
      typeof rawPersen?.asas === 'number' && Number.isFinite(rawPersen.asas)
        ? rawPersen.asas
        : DEFAULT_PERSENTASE.asas;
    if (typeof rawPersen?.aslm === 'number' && Number.isFinite(rawPersen.aslm)) {
      const gabungLM = lmPersen + rawPersen.aslm;
      if (Math.abs(gabungLM + asasPersen - 100) < 0.001) {
        lmPersen = gabungLM;
      } else {
        lmPersen = DEFAULT_PERSENTASE.lm;
        asasPersen = DEFAULT_PERSENTASE.asas;
      }
    }
    const persentase: PengaturanPersentaseData = {
      lm: lmPersen,
      asas: asasPersen,
    };

    const metodeSaved = parsed.konversi?.metodePerhitungan;
    const pembulatanSaved = parsed.konversi?.pembulatanKonversi;
    const punyaKkmTersimpan =
      typeof parsed.konversi?.kkm === 'number' &&
      Number.isFinite(parsed.konversi.kkm);
    const konversi: PengaturanKonversiData = {
      nilaiTertinggi:
        typeof parsed.konversi?.nilaiTertinggi === 'number' &&
        Number.isFinite(parsed.konversi.nilaiTertinggi)
          ? parsed.konversi.nilaiTertinggi
          : DEFAULT_KONVERSI.nilaiTertinggi,
      kkm: punyaKkmTersimpan
        ? (parsed.konversi!.kkm as number)
        : DEFAULT_KONVERSI.kkm,
      pembulatanKonversi:
        pembulatanSaved === 'ke_atas' ||
        pembulatanSaved === 'ke_bawah' ||
        pembulatanSaved === 'terdekat'
          ? pembulatanSaved
          : DEFAULT_KONVERSI.pembulatanKonversi,
      metodePerhitungan:
        metodeSaved === 'konversi_di_bawah_kkm' ||
        metodeSaved === 'tanpa_konversi'
          ? metodeSaved
          : 'konversi_penuh',
      anggapKosongNol: Boolean(parsed.konversi?.anggapKosongNol),
    };

    const daftarSiswa: DataSiswa[] =
      Array.isArray(parsed.daftarSiswa) && parsed.daftarSiswa.length > 0
        ? parsed.daftarSiswa.map((s, idx) => ({
            id: typeof s?.id === 'string' ? s.id : buatSiswaBaru(idx + 1).id,
            nama: typeof s?.nama === 'string' ? s.nama : '',
            lp: s?.lp === 'L' || s?.lp === 'P' ? s.lp : '',
            nilai: {
              ...buatNilaiKosong(),
              ...(typeof s?.nilai === 'object' && s.nilai !== null ? s.nilai : {}),
            },
          }))
        : buatDaftarSiswaAwal(JUMLAH_BARIS_AWAL);

    const pId = parsed.identitas;
    const identitas: IdentitasRaporData = {
      namaSekolah: typeof pId?.namaSekolah === 'string' ? pId.namaSekolah : defaultIdentitas.namaSekolah,
      mataPelajaran: typeof pId?.mataPelajaran === 'string' ? pId.mataPelajaran : defaultIdentitas.mataPelajaran,
      kelas: typeof pId?.kelas === 'string' ? pId.kelas : defaultIdentitas.kelas,
      semester: pId?.semester === 'Genap' ? 'Genap' : 'Ganjil',
      tahunPelajaran: typeof pId?.tahunPelajaran === 'string' ? pId.tahunPelajaran : defaultIdentitas.tahunPelajaran,
      namaGuru: typeof pId?.namaGuru === 'string' ? pId.namaGuru : defaultIdentitas.namaGuru,
      nipGuru: typeof pId?.nipGuru === 'string' ? pId.nipGuru : defaultIdentitas.nipGuru,
      namaKepalaSekolah: typeof pId?.namaKepalaSekolah === 'string' ? pId.namaKepalaSekolah : defaultIdentitas.namaKepalaSekolah,
      nipKepalaSekolah: typeof pId?.nipKepalaSekolah === 'string' ? pId.nipKepalaSekolah : defaultIdentitas.nipKepalaSekolah,
      tempatTtd: typeof pId?.tempatTtd === 'string' ? pId.tempatTtd : defaultIdentitas.tempatTtd,
      tanggalTtd:
        typeof pId?.tanggalTtd === 'string' && pId.tanggalTtd.trim() !== ''
          ? pId.tanggalTtd
          : defaultIdentitas.tanggalTtd,
    };

    const pOpsi = parsed.opsiEkspor;
    const opsiEkspor: OpsiEksporDokumen = {
      formatIsi: pOpsi?.formatIsi === 'lengkap' ? 'lengkap' : 'ringkas',
      sertakanAsliDanKeterangan: Boolean(pOpsi?.sertakanAsliDanKeterangan),
      ukuranKertas: pOpsi?.ukuranKertas === 'F4' ? 'F4' : 'A4',
      predikat: {
        tampilkanPredikat: Boolean(pOpsi?.predikat?.tampilkanPredikat),
        batasA:
          typeof pOpsi?.predikat?.batasA === 'number' && Number.isFinite(pOpsi.predikat.batasA)
            ? pOpsi.predikat.batasA
            : DEFAULT_PREDIKAT.batasA,
        batasB:
          typeof pOpsi?.predikat?.batasB === 'number' && Number.isFinite(pOpsi.predikat.batasB)
            ? pOpsi.predikat.batasB
            : DEFAULT_PREDIKAT.batasB,
      },
    };

    return { persentase, konversi, daftarSiswa, identitas, opsiEkspor };
  } catch {
    return {
      persentase: { ...DEFAULT_PERSENTASE },
      konversi: { ...DEFAULT_KONVERSI },
      daftarSiswa: buatDaftarSiswaAwal(JUMLAH_BARIS_AWAL),
      identitas: defaultIdentitas,
      opsiEkspor: defaultOpsi,
    };
  }
}

interface ToastState {
  id: number;
  pesan: string;
  tipe: 'sukses' | 'info';
}

export default function App() {
  const dataAwal = useMemo(() => muatDataAwal(), []);

  const [persentase, setPersentase] = useState<PengaturanPersentaseData>(
    dataAwal.persentase
  );
  const [konversiCfg, setKonversiCfg] = useState<PengaturanKonversiData>(
    dataAwal.konversi
  );
  const [daftarSiswa, setDaftarSiswa] = useState<DataSiswa[]>(
    dataAwal.daftarSiswa
  );
  const [identitas, setIdentitas] = useState<IdentitasRaporData>(
    dataAwal.identitas
  );
  const [opsiEkspor, setOpsiEkspor] = useState<OpsiEksporDokumen>(
    dataAwal.opsiEkspor
  );

  const [statusSimpan, setStatusSimpan] = useState<'tersimpan' | 'menyimpan'>(
    'tersimpan'
  );
  const [indeksHapus, setIndeksHapus] = useState<number | null>(null);
  const [dialogResetTerbuka, setDialogResetTerbuka] = useState(false);
  const [dialogImporTerbuka, setDialogImporTerbuka] = useState(false);
  const [dialogContohTerbuka, setDialogContohTerbuka] = useState(false);
  const [dialogUnduhCetakTerbuka, setDialogUnduhCetakTerbuka] = useState(false);
  const [targetKurangiBaris, setTargetKurangiBaris] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const tampilkanToast = useCallback(
    (pesan: string, tipe: 'sukses' | 'info' = 'sukses') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({ id, pesan, tipe });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3400);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Simpan otomatis ke localStorage setiap kali ada perubahan
  useEffect(() => {
    setStatusSimpan('menyimpan');
    const timer = window.setTimeout(() => {
      try {
        const payload: DataTersimpan = {
          persentase,
          konversi: konversiCfg,
          daftarSiswa,
          identitas,
          opsiEkspor,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Abaikan jika penyimpanan penuh/diblokir
      }
      setStatusSimpan('tersimpan');
    }, 180);

    return () => window.clearTimeout(timer);
  }, [persentase, konversiCfg, daftarSiswa, identitas, opsiEkspor]);

  // Hitung hasil per siswa secara real-time dengan MinAsli & MaxAsli per kolom kelas
  const daftarHasil = useMemo(() => {
    return hitungSemuaHasilSiswa(daftarSiswa, persentase, konversiCfg);
  }, [daftarSiswa, persentase, konversiCfg]);

  // Hitung ringkasan statistik kelas secara real-time
  const statistik = useMemo(() => {
    return hitungRingkasanStatistik(daftarHasil, daftarSiswa);
  }, [daftarHasil, daftarSiswa]);

  const handleUbahNama = useCallback((index: number, nama: string) => {
    setDaftarSiswa((prev) =>
      prev.map((s, i) => (i === index ? { ...s, nama } : s))
    );
  }, []);

  const handleUbahLP = useCallback((index: number, lp: JenisKelamin) => {
    setDaftarSiswa((prev) =>
      prev.map((s, i) => (i === index ? { ...s, lp } : s))
    );
  }, []);

  const handleUbahNilai = useCallback(
    (index: number, kunci: KunciNilai, nilai: string, dibatasi?: boolean) => {
      setDaftarSiswa((prev) =>
        prev.map((s, i) =>
          i === index
            ? {
                ...s,
                nilai: {
                  ...s.nilai,
                  [kunci]: nilai,
                },
              }
            : s
        )
      );
      if (dibatasi) {
        tampilkanToast('Nilai dibatasi otomatis ke rentang 0–100', 'info');
      }
    },
    [tampilkanToast]
  );

  const handleTempelData = useCallback(
    (startRow: number, startColIndex: number, matriks: string[][]) => {
      if (matriks.length === 0) return;

      setDaftarSiswa((prev) => {
        const targetJumlahBaris = Math.max(prev.length, startRow + matriks.length);
        const salinan = [...prev];
        while (salinan.length < targetJumlahBaris) {
          salinan.push(buatSiswaBaru(salinan.length + 1));
        }

        for (let r = 0; r < matriks.length; r++) {
          const targetRow = startRow + r;
          const rowData = {
            ...salinan[targetRow],
            nilai: { ...salinan[targetRow].nilai },
          };

          const selBaris = matriks[r];
          for (let c = 0; c < selBaris.length; c++) {
            const targetCol = startColIndex + c;
            if (targetCol >= KOLOM_EDITABLE.length) break;
            const kunciKolom = KOLOM_EDITABLE[targetCol];
            const nilaiMentah = (selBaris[c] ?? '').trim();

            if (kunciKolom === 'nama') {
              rowData.nama = nilaiMentah;
            } else if (kunciKolom === 'lp') {
              const upper = nilaiMentah.toUpperCase();
              if (upper === 'L' || upper.startsWith('LAKI')) {
                rowData.lp = 'L';
              } else if (upper === 'P' || upper.startsWith('PEREMPUAN')) {
                rowData.lp = 'P';
              } else if (nilaiMentah === '' || nilaiMentah === '-') {
                rowData.lp = '';
              }
            } else {
              rowData.nilai[kunciKolom] =
                nilaiMentah === '' || nilaiMentah === '-'
                  ? ''
                  : normalisasiNilaiPadaBlur(nilaiMentah);
            }
          }

          salinan[targetRow] = rowData;
        }

        return salinan;
      });

      tampilkanToast('Data dari clipboard berhasil ditempel');
    },
    [tampilkanToast]
  );

  const handleTambahSiswa = useCallback(() => {
    setDaftarSiswa((prev) => [...prev, buatSiswaBaru(prev.length + 1)]);
    tampilkanToast('Siswa baru ditambahkan');
  }, [tampilkanToast]);

  const handleAturJumlahSiswa = useCallback(
    (jumlahBaru: number) => {
      if (jumlahBaru < 1) return;
      if (jumlahBaru === daftarSiswa.length) return;

      if (jumlahBaru > daftarSiswa.length) {
        setDaftarSiswa((prev) => {
          const tambahan = Array.from(
            { length: jumlahBaru - prev.length },
            (_, idx) => buatSiswaBaru(prev.length + idx + 1)
          );
          return [...prev, ...tambahan];
        });
        tampilkanToast(`Jumlah baris siswa diatur menjadi ${jumlahBaru}`);
        return;
      }

      // Cek apakah ada data di baris yang akan terpotong
      const barisTerpotong = daftarSiswa.slice(jumlahBaru);
      const adaDataTerpotong = barisTerpotong.some(apakahSiswaTerisi);
      if (adaDataTerpotong) {
        setTargetKurangiBaris(jumlahBaru);
        return;
      }

      setDaftarSiswa((prev) => prev.slice(0, jumlahBaru));
      tampilkanToast(`Jumlah baris siswa diatur menjadi ${jumlahBaru}`);
    },
    [daftarSiswa, tampilkanToast]
  );

  const handleKonfirmasiKurangiBaris = useCallback(() => {
    if (targetKurangiBaris === null) return;
    const target = targetKurangiBaris;
    setDaftarSiswa((prev) => prev.slice(0, target));
    setTargetKurangiBaris(null);
    tampilkanToast(`Jumlah baris siswa diatur menjadi ${target}`);
  }, [targetKurangiBaris, tampilkanToast]);

  const handleTerapkanIsiContoh = useCallback(() => {
    setPersentase({ ...DEFAULT_PERSENTASE });
    setKonversiCfg({ ...DEFAULT_KONVERSI });
    setDaftarSiswa((prev) => buatDataContoh(prev.length));
    setDialogContohTerbuka(false);
    tampilkanToast('Data contoh berhasil diisikan');
  }, [tampilkanToast]);

  const handleMintaIsiContoh = useCallback(() => {
    const adaData = daftarSiswa.some(apakahSiswaTerisi);
    if (adaData) {
      setDialogContohTerbuka(true);
    } else {
      handleTerapkanIsiContoh();
    }
  }, [daftarSiswa, handleTerapkanIsiContoh]);

  const handleTerapkanImporExcel = useCallback(
    (siswaImpor: DataSiswa[], mode: ModeImporExcel) => {
      if (siswaImpor.length === 0) return;

      if (mode === 'ganti') {
        setDaftarSiswa(siswaImpor);
      } else {
        setDaftarSiswa((prev) => {
          // Cari indeks terakhir baris yang sudah terisi
          let indeksTerisiTerakhir = -1;
          for (let i = prev.length - 1; i >= 0; i--) {
            if (apakahSiswaTerisi(prev[i])) {
              indeksTerisiTerakhir = i;
              break;
            }
          }

          const mulaiSisip = indeksTerisiTerakhir + 1;
          const salinan = [...prev];

          for (let i = 0; i < siswaImpor.length; i++) {
            const targetIdx = mulaiSisip + i;
            if (targetIdx < salinan.length) {
              salinan[targetIdx] = siswaImpor[i];
            } else {
              salinan.push(siswaImpor[i]);
            }
          }

          return salinan;
        });
      }

      setDialogImporTerbuka(false);
      tampilkanToast(`Berhasil mengimpor ${siswaImpor.length} siswa dari Excel`);
    },
    [tampilkanToast]
  );

  const handleKonfirmasiHapus = useCallback(() => {
    if (indeksHapus === null) return;
    setDaftarSiswa((prev) => {
      if (prev.length <= 1) {
        return [buatSiswaBaru(1)];
      }
      return prev.filter((_, i) => i !== indeksHapus);
    });
    setIndeksHapus(null);
    tampilkanToast('Siswa berhasil dihapus');
  }, [indeksHapus, tampilkanToast]);

  const handleSimpanExcel = useCallback(() => {
    eksporKeExcel(daftarSiswa, daftarHasil, persentase, konversiCfg);
    tampilkanToast('File Excel berwarna berhasil diunduh');
  }, [daftarSiswa, daftarHasil, persentase, konversiCfg, tampilkanToast]);

  const handleUnduhExcel = useCallback(() => {
    eksporDokumenExcel(
      daftarSiswa,
      daftarHasil,
      persentase,
      konversiCfg,
      identitas,
      opsiEkspor
    );
    tampilkanToast('File berhasil diunduh');
  }, [daftarSiswa, daftarHasil, persentase, konversiCfg, identitas, opsiEkspor, tampilkanToast]);

  const handleUnduhPDF = useCallback(() => {
    eksporDokumenPDF(
      daftarSiswa,
      daftarHasil,
      persentase,
      konversiCfg,
      identitas,
      opsiEkspor
    );
    tampilkanToast('File berhasil diunduh');
  }, [daftarSiswa, daftarHasil, persentase, konversiCfg, identitas, opsiEkspor, tampilkanToast]);

  const handleUnduhCSV = useCallback(() => {
    eksporDokumenCSV(
      daftarSiswa,
      daftarHasil,
      konversiCfg,
      identitas,
      opsiEkspor
    );
    tampilkanToast('File berhasil diunduh');
  }, [daftarSiswa, daftarHasil, konversiCfg, identitas, opsiEkspor, tampilkanToast]);

  const handleCetak = useCallback(() => {
    setDialogUnduhCetakTerbuka(false);
    window.setTimeout(() => {
      window.print();
    }, 80);
  }, []);

  const handleKosongkanNilai = useCallback(() => {
    setDaftarSiswa((prev) =>
      prev.map((s) => ({
        ...s,
        nilai: buatNilaiKosong(),
      }))
    );
    setDialogResetTerbuka(false);
    tampilkanToast('Semua nilai berhasil dikosongkan');
  }, [tampilkanToast]);

  const handleResetTotal = useCallback(() => {
    setPersentase({ ...DEFAULT_PERSENTASE });
    setKonversiCfg({ ...DEFAULT_KONVERSI });
    setDaftarSiswa(buatDaftarSiswaAwal(JUMLAH_BARIS_AWAL));
    setDialogResetTerbuka(false);
    tampilkanToast('Data berhasil direset ke kondisi awal');
  }, [tampilkanToast]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Utama Layar */}
      <header className="no-print bg-indigo-700 text-white border-b border-indigo-800 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Aplikasi Konversi Nilai Rapor
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
              Konversi nilai asli ke nilai rapor sesuai KKM secara otomatis
            </p>
          </div>

          <div
            className="flex items-center gap-1.5 text-xs sm:text-sm text-indigo-100 shrink-0"
            aria-live="polite"
          >
            <Check className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
            <span>
              {statusSimpan === 'menyimpan'
                ? 'Menyimpan...'
                : 'Tersimpan otomatis'}
            </span>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 print-container">
        {/* Identitas Rapor (Kop Laporan) */}
        <IdentitasRapor nilai={identitas} onChange={setIdentitas} />

        {/* Bagian 1: Dua Kotak Setting */}
        <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PengaturanPersentase nilai={persentase} onChange={setPersentase} />
          <PengaturanKonversi nilai={konversiCfg} onChange={setKonversiCfg} />
        </div>

        {/* Bagian 2: Ringkasan Statistik */}
        <div className="no-print">
          <RingkasanStatistik
            statistik={statistik}
            kkm={konversiCfg.kkm}
          />
        </div>

        {/* Toolbar Aksi */}
        <Toolbar
          onTambahSiswa={handleTambahSiswa}
          onAturJumlahSiswa={handleAturJumlahSiswa}
          onBukaImporExcel={() => setDialogImporTerbuka(true)}
          onIsiContoh={handleMintaIsiContoh}
          onSimpanExcel={handleSimpanExcel}
          onBukaUnduhCetak={() => setDialogUnduhCetakTerbuka(true)}
          onBukaReset={() => setDialogResetTerbuka(true)}
          jumlahBaris={daftarSiswa.length}
        />

        {/* Bagian 3: Tabel Utama (disembunyikan saat print; diganti DokumenCetak) */}
        <div className="no-print">
          <TabelNilai
            daftarSiswa={daftarSiswa}
            daftarHasil={daftarHasil}
            kkm={konversiCfg.kkm}
            metodePerhitungan={konversiCfg.metodePerhitungan}
            pembulatanKonversi={konversiCfg.pembulatanKonversi}
            onUbahPembulatanKonversi={(pembulatanKonversi) =>
              setKonversiCfg((prev) => ({ ...prev, pembulatanKonversi }))
            }
            anggapKosongNol={konversiCfg.anggapKosongNol}
            onUbahNama={handleUbahNama}
            onUbahLP={handleUbahLP}
            onUbahNilai={handleUbahNilai}
            onTempelData={handleTempelData}
            onMintaHapus={(idx) => setIndeksHapus(idx)}
          />
        </div>

        {/* Dokumen Resmi Khusus Mode Cetak */}
        <DokumenCetak
          daftarSiswa={daftarSiswa}
          daftarHasil={daftarHasil}
          persentase={persentase}
          konversiCfg={konversiCfg}
          identitas={identitas}
          opsi={opsiEkspor}
          mode="print"
        />

        {/* Petunjuk Singkat di Bawah Tabel */}
        <footer className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 pt-1 pb-4">
          <p>
            Gunakan tombol Enter, Tab, atau Panah untuk berpindah sel seperti di Excel. Anda juga dapat menyalin dan menempel blok data langsung dari Excel atau mengunggah file Excel.
          </p>
          <p className="tabular-nums shrink-0">
            Total baris: {daftarSiswa.length} · Kolom kuning terisi otomatis
          </p>
        </footer>
      </main>

      {/* Dialog Unduh / Cetak Dokumen */}
      <DialogUnduhCetak
        terbuka={dialogUnduhCetakTerbuka}
        opsi={opsiEkspor}
        onChangeOpsi={setOpsiEkspor}
        daftarSiswa={daftarSiswa}
        daftarHasil={daftarHasil}
        persentase={persentase}
        konversiCfg={konversiCfg}
        identitas={identitas}
        onUnduhExcel={handleUnduhExcel}
        onUnduhPDF={handleUnduhPDF}
        onUnduhCSV={handleUnduhCSV}
        onCetak={handleCetak}
        onBatal={() => setDialogUnduhCetakTerbuka(false)}
      />

      {/* Dialog Impor Siswa dari Excel */}
      <DialogImporExcel
        terbuka={dialogImporTerbuka}
        onTerapkanImpor={handleTerapkanImporExcel}
        onBatal={() => setDialogImporTerbuka(false)}
      />

      {/* Dialog Konfirmasi Isi Contoh */}
      <DialogIsiContoh
        terbuka={dialogContohTerbuka}
        onKonfirmasi={handleTerapkanIsiContoh}
        onBatal={() => setDialogContohTerbuka(false)}
      />

      {/* Dialog Konfirmasi Kurangi Baris */}
      <DialogKurangiBaris
        terbuka={targetKurangiBaris !== null}
        jumlahSekarang={daftarSiswa.length}
        jumlahTarget={targetKurangiBaris}
        onKonfirmasi={handleKonfirmasiKurangiBaris}
        onBatal={() => setTargetKurangiBaris(null)}
      />

      {/* Dialog Konfirmasi Hapus Siswa */}
      <DialogHapusSiswa
        terbuka={indeksHapus !== null}
        namaSiswa={indeksHapus !== null ? daftarSiswa[indeksHapus]?.nama ?? '' : ''}
        nomorUrut={indeksHapus !== null ? indeksHapus + 1 : 0}
        onKonfirmasi={handleKonfirmasiHapus}
        onBatal={() => setIndeksHapus(null)}
      />

      {/* Dialog Konfirmasi Reset */}
      <DialogReset
        terbuka={dialogResetTerbuka}
        onKosongkanNilai={handleKosongkanNilai}
        onResetTotal={handleResetTotal}
        onBatal={() => setDialogResetTerbuka(false)}
      />

      {/* Toast Notifikasi */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 max-w-sm"
        >
          {toast.tipe === 'sukses' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          )}
          <span className="text-sm font-medium">{toast.pesan}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
