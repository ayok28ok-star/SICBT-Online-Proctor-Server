export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_VERSION = '1.2.0';
export const APP_BUILD_DATE = '2026-12-15';
export const APP_NAME = 'SICBT-Online Exam Proktor';

export const APP_RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '1.2.0',
    date: '2026-12-15',
    title: 'Instalasi Exam Proktor (PWA) & Pembaruan Versi Otomatis',
    highlights: [
      'Menambahkan tombol Instal Exam Proktor untuk pemasangan langsung di Desktop, ChromeOS, maupun Mobile sebagai aplikasi mandiri.',
      'Menambahkan pusat Update Aplikasi & Versi untuk pemeriksaan pembaruan Service Worker dan sinkronisasi versi server secara langsung.',
      'Menambahkan indikator status koneksi online/offline untuk kesiapan ruang ujian.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-14',
    title: 'Pembaruan Login Proktor, Token 15 Menit & Berita Acara ANBK',
    highlights: [
      'Rilis Token Soal otomatis dengan interval 15 menit dan hitung mundur real-time di Monitoring Ujian.',
      'Format dokumen Preview & Cetak PDF Berita Acara disesuaikan dengan standar ANBK tanpa garis tabel pada blok tanda tangan.',
      'Pembaruan halaman Login Server Proktor dengan logo sekolah tersimpan, fitur Daftar Proktor Baru, dan Lupa Password berbasis verifikasi NPSN.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-01',
    title: 'Rilis Awal SICBT-Online Proctor Server',
    highlights: [
      'Manajemen Data Siswa, Guru & Mata Pelajaran, Bank Soal Multimedia & Rumus KaTeX.',
      'Daftar Hadir & Berita Acara cetak PDF, Monitoring Ujian ANBK, serta integrasi Google Spreadsheet & Apps Script.',
    ],
  },
];

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}
