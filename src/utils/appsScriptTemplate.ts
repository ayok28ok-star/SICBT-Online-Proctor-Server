export const APPS_SCRIPT_CODE_GS = `/**
 * SICBT-Online Proctor Server - Google Apps Script Connector (Code.gs)
 * Mengelola sinkronisasi otomatis data ujian dan rekap nilai ke Google Spreadsheet.
 *
 * Cara Pasang:
 * 1. Buka Google Spreadsheet baru atau yang sudah ada.
 * 2. Klik menu Extensions -> Apps Script.
 * 3. Hapus isi editor, tempel seluruh kode ini, lalu simpan (Ctrl+S).
 * 4. Klik Deploy -> New deployment -> Type: Web app.
 * 5. Execute as: Me | Who has access: Anyone.
 * 6. Salin URL Web App (/exec) dan tempel pada menu Integrasi Spreadsheet di SICBT-Online.
 */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === 'ping') {
    return jsonResponse({
      ok: true,
      message: 'Koneksi Google Apps Script SICBT-Online aktif.',
      spreadsheetName: ss.getName(),
      spreadsheetUrl: ss.getUrl(),
      timestamp: new Date().toISOString()
    });
  }

  if (action === 'pull') {
    return jsonResponse({
      ok: true,
      spreadsheetName: ss.getName(),
      students: readSheetObjects(ss, 'Siswa'),
      teachers: readSheetObjects(ss, 'Guru_Mapel'),
      rekapNilai: readSheetObjects(ss, 'Rekap_Nilai'),
      timestamp: new Date().toISOString()
    });
  }

  return jsonResponse({ ok: false, message: 'Aksi GET tidak dikenali.' });
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (payload.school) {
      writeTable(ss, 'Setting_Sekolah',
        ['Nama Sekolah', 'NPSN', 'Akreditasi', 'Kepala Sekolah', 'NIP', 'Alamat', 'Proktor Utama'],
        [[
          payload.school.namaSekolah || '',
          payload.school.npsn || '',
          payload.school.akreditasi || '',
          payload.school.namaKepalaSekolah || '',
          payload.school.nipKepalaSekolah || '',
          payload.school.alamat || '',
          payload.school.proktorUtama || ''
        ]]
      );
    }

    if (Array.isArray(payload.students)) {
      writeTable(ss, 'Siswa',
        ['No', 'Nomor Ujian', 'Nama Siswa', 'Kelas'],
        payload.students.map(function(s) {
          return [s.no, s.nomorUjian, s.namaSiswa, s.kelas];
        })
      );
    }

    if (Array.isArray(payload.teachers)) {
      writeTable(ss, 'Guru_Mapel',
        ['No', 'Nama Guru', 'Mata Pelajaran'],
        payload.teachers.map(function(t) {
          return [t.no, t.namaGuru, t.mataPelajaran];
        })
      );
    }

    if (Array.isArray(payload.examSchedules)) {
      writeTable(ss, 'Setting_Ujian',
        ['Hari & Tanggal', 'Mata Pelajaran', 'Waktu Awal', 'Waktu Akhir', 'Status', 'Token Soal', 'Interval Rilis (Menit)'],
        payload.examSchedules.map(function(ex) {
          return [ex.hariTanggal, ex.mataPelajaran, ex.waktuAwal, ex.waktuAkhir, ex.status, ex.tokenSoal, ex.tokenIntervalMinutes || 15];
        })
      );
    }

    if (Array.isArray(payload.questions)) {
      writeTable(ss, 'Bank_Soal',
        ['No', 'Jenis Ujian', 'Mata Pelajaran', 'Bentuk Soal', 'KKM', 'Bobot PG', 'Bobot PGK', 'Bobot Uraian', 'Pertanyaan', 'Kunci'],
        payload.questions.map(function(q) {
          var kunci = q.bentukSoal === 'PG' ? q.kunciPG : (q.bentukSoal === 'PGK' ? (q.kunciPGK || []).join(',') : q.kunciEssay);
          return [
            q.no, q.jenisUjian, q.mataPelajaran, q.bentukSoal,
            q.kkm, q.bobotPG, q.bobotPGK, q.bobotEssay,
            stripHtml(q.pertanyaan && q.pertanyaan.html ? q.pertanyaan.html : ''),
            kunci
          ];
        })
      );
    }

    if (Array.isArray(payload.attendances)) {
      writeTable(ss, 'Daftar_Hadir',
        ['Hari & Tanggal', 'Mata Pelajaran', 'Kelas', 'Nomor Ujian', 'Nama Siswa', 'Status Kehadiran'],
        payload.attendances.map(function(a) {
          return [a.hariTanggal, a.mataPelajaran, a.kelas, a.nomorUjian, a.namaSiswa, a.statusKehadiran];
        })
      );
    }

    if (Array.isArray(payload.beritaAcaraList)) {
      writeTable(ss, 'Berita_Acara',
        ['Hari & Tanggal', 'Mata Pelajaran', 'Kelas', 'Peserta', 'Hadir', 'Tidak Hadir', 'Catatan Penting', 'Proktor', 'Pengawas', 'Kepala Sekolah'],
        payload.beritaAcaraList.map(function(b) {
          return [b.hariTanggal, b.mataPelajaran, b.kelas, b.jumlahPeserta, b.jumlahHadir, b.jumlahTidakHadir, b.catatanPenting, b.namaProktor, b.namaPengawas, b.namaKepalaSekolah];
        })
      );
    }

    if (Array.isArray(payload.monitoring)) {
      var kkm = (payload.bankConfig && payload.bankConfig.kkm) ? Number(payload.bankConfig.kkm) : 75;
      writeTable(ss, 'Monitoring_Ujian',
        ['Nomor Ujian', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Status', 'Progress Soal', 'Sisa Waktu (Menit)', 'Nilai Akhir'],
        payload.monitoring.map(function(m) {
          return [m.nomorUjian, m.namaSiswa, m.kelas, m.mataPelajaran, m.status, m.soalDijawab + '/' + m.totalSoal, m.sisaWaktuMenit, m.nilaiAkhir];
        })
      );

      // Rekap Nilai Otomatis lengkap dengan status ketuntasan KKM
      writeTable(ss, 'Rekap_Nilai',
        ['No', 'Nomor Ujian', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Nilai PG', 'Nilai PGK', 'Nilai Essay', 'Nilai Akhir', 'KKM', 'Keterangan'],
        payload.monitoring.map(function(m, idx) {
          var statusKkm = Number(m.nilaiAkhir) >= kkm ? 'TUNTAS' : 'REMEDIAL';
          return [idx + 1, m.nomorUjian, m.namaSiswa, m.kelas, m.mataPelajaran, m.nilaiPG, m.nilaiPGK, m.nilaiEssay, m.nilaiAkhir, kkm, statusKkm];
        })
      );
    }

    return jsonResponse({
      ok: true,
      message: 'Seluruh data ujian dan rekap nilai berhasil disinkronkan ke Google Spreadsheet.',
      spreadsheetUrl: ss.getUrl(),
      syncedAt: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({ ok: false, message: 'Gagal memproses payload: ' + err.toString() });
  }
}

function writeTable(ss, sheetName, headers, rows) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#e2e8f0');
  if (rows && rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
  sheet.setFrozenRows(1);
}

function readSheetObjects(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  var list = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[String(headers[j])] = values[i][j];
    }
    list.push(obj);
  }
  return list;
}

function stripHtml(html) {
  return String(html || '').replace(/<[^>]*>?/gm, ' ').replace(/\\s+/g, ' ').trim();
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
`;
