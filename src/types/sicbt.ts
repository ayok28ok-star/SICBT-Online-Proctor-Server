export type AkreditasiType = 'A' | 'B' | 'C';

export type ExamCategory = 'Ulangan Harian' | 'STS' | 'SAS';

export type QuestionType = 'PG' | 'PGK' | 'ESSAY';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alfa';

export type ExamStatus = 'Aktif' | 'Terjadwal' | 'Selesai';

export type MonitoringStatus =
  | 'Belum Mulai'
  | 'Mengerjakan'
  | 'Selesai'
  | 'Terkunci'
  | 'Trouble';

export interface SchoolSettings {
  logoDataUrl: string;
  namaSekolah: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  npsn: string;
  akreditasi: AkreditasiType;
  alamat: string;
  kabupatenKota: string;
  telepon: string;
  proktorUtama: string;
  pengawasDefault: string;
}

export interface ExamSchedule {
  id: string;
  hariTanggal: string;
  mataPelajaran: string;
  waktuAwal: string;
  waktuAkhir: string;
  status: ExamStatus;
  tokenSoal: string;
  tokenIntervalMinutes: number;
  tokenReleasedAt: string;
  sesi: string;
}

export interface Student {
  id: string;
  no: number;
  fotoUrl: string;
  nomorUjian: string;
  namaSiswa: string;
  kelas: string;
}

export interface Teacher {
  id: string;
  no: number;
  namaGuru: string;
  mataPelajaran: string;
}

export interface AttendanceRecord {
  id: string;
  hariTanggal: string;
  mataPelajaran: string;
  kelas: string;
  nomorUjian: string;
  namaSiswa: string;
  statusKehadiran: AttendanceStatus;
}

export interface BeritaAcaraRecord {
  id: string;
  hariTanggal: string;
  mataPelajaran: string;
  kelas: string;
  jumlahPeserta: number;
  jumlahHadir: number;
  jumlahTidakHadir: number;
  catatanPenting: string;
  namaProktor?: string;
  namaPengawas?: string;
  namaKepalaSekolah?: string;
  ttdProktor?: string;
  ttdPengawas?: string;
  ttdKepalaSekolah?: string;
  createdAt: string;
}

export interface RichContentBlock {
  html: string;
  fontFamily: string;
  fontSize: string;
  imageDataUrl: string;
}

export interface QuestionBankConfig {
  jenisUjian: ExamCategory;
  mataPelajaran: string;
  kkm: number;
  bobotPG: number;
  bobotPGK: number;
  bobotEssay: number;
}

export interface QuestionItem {
  id: string;
  no: number;
  jenisUjian: ExamCategory;
  mataPelajaran: string;
  kkm: number;
  bobotPG: number;
  bobotPGK: number;
  bobotEssay: number;
  bentukSoal: QuestionType;
  pertanyaan: RichContentBlock;
  opsiA: RichContentBlock;
  opsiB: RichContentBlock;
  opsiC: RichContentBlock;
  opsiD: RichContentBlock;
  kunciPG: OptionKey;
  kunciPGK: OptionKey[];
  kunciEssay: string;
}

export interface MonitoringSession {
  id: string;
  studentId: string;
  nomorUjian: string;
  namaSiswa: string;
  kelas: string;
  mataPelajaran: string;
  status: MonitoringStatus;
  sisaWaktuMenit: number;
  soalDijawab: number;
  totalSoal: number;
  nilaiPG: number;
  nilaiPGK: number;
  nilaiEssay: number;
  nilaiAkhir: number;
  ipClient: string;
  tokenDigunakan: string;
  terakhirAktif: string;
  catatanTrouble?: string;
}

export interface SpreadsheetConfig {
  appsScriptUrl: string;
  spreadsheetId: string;
  autoSync: boolean;
  lastSyncedAt: string;
  lastSyncStatus: 'idle' | 'success' | 'error';
  lastSyncMessage: string;
}

export interface ProctorState {
  school: SchoolSettings;
  examSchedules: ExamSchedule[];
  activeExamId: string;
  students: Student[];
  teachers: Teacher[];
  attendances: AttendanceRecord[];
  beritaAcaraList: BeritaAcaraRecord[];
  bankConfig: QuestionBankConfig;
  questions: QuestionItem[];
  monitoring: MonitoringSession[];
  spreadsheet: SpreadsheetConfig;
  updatedAt: string;
}

export type ActiveMenu =
  | 'dashboard'
  | 'siswa'
  | 'guru'
  | 'daftar-hadir'
  | 'berita-acara'
  | 'bank-soal'
  | 'monitoring'
  | 'setting-ujian'
  | 'setting-sekolah'
  | 'integrasi-spreadsheet';
