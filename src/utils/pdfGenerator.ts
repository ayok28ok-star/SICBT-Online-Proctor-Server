import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AttendanceRecord, BeritaAcaraRecord, SchoolSettings } from '../types/sicbt';

function drawSchoolHeader(doc: jsPDF, school: SchoolSettings): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  let startY = 14;

  if (school.logoDataUrl) {
    try {
      const format = school.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(school.logoDataUrl, format, 16, 12, 20, 20);
    } catch {
      // Ignore malformed image
    }
  }

  const centerX = pageWidth / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text((school.namaSekolah || 'SEKOLAH MENENGAH ATAS').toUpperCase(), centerX, startY + 4, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `NPSN: ${school.npsn || '-'}  |  Akreditasi: ${school.akreditasi || 'A'}  |  Telp: ${school.telepon || '-'}`,
    centerX,
    startY + 10,
    { align: 'center' }
  );
  doc.text(
    `${school.alamat || ''}${school.kabupatenKota ? `, ${school.kabupatenKota}` : ''}`,
    centerX,
    startY + 15,
    { align: 'center' }
  );

  const lineY = startY + 20;
  doc.setLineWidth(0.8);
  doc.line(14, lineY, pageWidth - 14, lineY);
  doc.setLineWidth(0.3);
  doc.line(14, lineY + 1.2, pageWidth - 14, lineY + 1.2);

  return lineY + 8;
}

function drawSignatureBlock(doc: jsPDF, startY: number, school: SchoolSettings) {
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = startY;
  if (y + 34 > pageHeight - 12) {
    doc.addPage();
    y = 22;
  }

  const col1X = 44;
  const col2X = 105;
  const col3X = 166;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Pengawas Ruang,', col1X, y, { align: 'center' });
  doc.text('Kepala Sekolah,', col2X, y, { align: 'center' });
  doc.text('Proktor Ujian,', col3X, y, { align: 'center' });

  const nameY = y + 20;
  doc.setFont('helvetica', 'bold');
  doc.text(school.pengawasDefault || '...........................', col1X, nameY, {
    align: 'center',
  });
  doc.text(school.namaKepalaSekolah || '...........................', col2X, nameY, {
    align: 'center',
  });
  doc.text(school.proktorUtama || '...........................', col3X, nameY, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`NIP. ${school.nipKepalaSekolah || '-'}`, col2X, nameY + 4.5, {
    align: 'center',
  });
}

export function generateDaftarHadirPdf(params: {
  school: SchoolSettings;
  records: AttendanceRecord[];
  hariTanggal: string;
  mataPelajaran: string;
  kelas: string;
}) {
  const { school, records, hariTanggal, mataPelajaran, kelas } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = drawSchoolHeader(doc, school);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('DAFTAR HADIR PESERTA UJIAN (SICBT-ONLINE)', pageWidth / 2, y, { align: 'center' });
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Hari / Tanggal : ${hariTanggal || '-'}`, 14, y);
  doc.text(`Kelas : ${kelas || 'Semua Kelas'}`, 125, y);
  y += 5;
  doc.text(`Mata Pelajaran : ${mataPelajaran || '-'}`, 14, y);
  doc.text(`Jumlah Peserta : ${records.length} siswa`, 125, y);
  y += 5;

  const tableBody = records.map((r, idx) => [
    String(idx + 1),
    r.nomorUjian || '-',
    r.namaSiswa,
    r.kelas,
    r.statusKehadiran,
    idx % 2 === 0 ? `${idx + 1}. .................` : `        ${idx + 1}. .................`,
  ]);

  autoTable(doc, {
    startY: y + 1,
    head: [['No', 'Nomor Ujian', 'Nama Siswa', 'Kelas', 'Status', 'Tanda Tangan']],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      lineColor: [180, 190, 205],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 28 },
      2: { cellWidth: 50 },
      3: { halign: 'center', cellWidth: 22 },
      4: { halign: 'center', cellWidth: 20 },
      5: { cellWidth: 52 },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 30;
  drawSignatureBlock(doc, finalY + 12, school);

  doc.save(`Daftar-Hadir-SICBT-${(kelas || 'Semua').replace(/\s+/g, '-')}.pdf`);
}

export function generateBeritaAcaraPdf(params: {
  school: SchoolSettings;
  record: BeritaAcaraRecord;
  waktuPelaksanaan?: string;
}) {
  const { school, record, waktuPelaksanaan } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = drawSchoolHeader(doc, school);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('BERITA ACARA PELAKSANAAN', pageWidth / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFontSize(11);
  doc.text('UJIAN BERBASIS KOMPUTER (SICBT-ONLINE)', pageWidth / 2, y, { align: 'center' });
  y += 9;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const intro = `Pada hari ini ${record.hariTanggal}, di ${school.namaSekolah}${
    school.kabupatenKota ? ` ${school.kabupatenKota}` : ''
  }, telah diselenggarakan Ujian Berbasis Komputer (SICBT-Online) dengan rincian sebagai berikut:`;
  const splitIntro = doc.splitTextToSize(intro, pageWidth - 28);
  doc.text(splitIntro, 14, y);
  y += splitIntro.length * 5 + 4;

  const infoRows: [string, string][] = [
    ['1. ID Server / NPSN', school.npsn || '-'],
    ['2. Sekolah / Madrasah', school.namaSekolah || '-'],
    ['3. Kabupaten / Kota', school.kabupatenKota || '-'],
    ['4. Hari / Tanggal', record.hariTanggal || '-'],
    ['5. Mata Pelajaran', record.mataPelajaran || '-'],
    ['6. Kelas / Rombel', record.kelas || '-'],
    ['7. Waktu Pelaksanaan', waktuPelaksanaan || '-'],
    ['8. Jumlah Peserta Terdaftar', `${record.jumlahPeserta} orang`],
    ['9. Jumlah Peserta Hadir', `${record.jumlahHadir} orang`],
    ['10. Jumlah Peserta Tidak Hadir', `${record.jumlahTidakHadir} orang`],
  ];

  doc.setFontSize(9.5);
  for (const [label, val] of infoRows) {
    doc.setFont('helvetica', 'normal');
    doc.text(label, 18, y);
    doc.text(':', 76, y);
    doc.setFont('helvetica', 'bold');
    doc.text(String(val), 80, y);
    y += 6;
  }

  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Catatan selama pelaksanaan ujian:', 14, y);
  y += 3;

  const noteText = record.catatanPenting || 'Pelaksanaan ujian berjalan tertib, aman, dan lancar.';
  const splitNote = doc.splitTextToSize(noteText, pageWidth - 36);
  const boxHeight = Math.max(22, splitNote.length * 5 + 8);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(14, y, pageWidth - 28, boxHeight);

  doc.setFont('helvetica', 'normal');
  doc.text(splitNote, 18, y + 6);
  y += boxHeight + 7;

  const closing =
    'Demikian berita acara ini dibuat dengan sesungguhnya untuk dapat dipergunakan sebagaimana mestinya.';
  const splitClosing = doc.splitTextToSize(closing, pageWidth - 28);
  doc.text(splitClosing, 14, y);
  y += splitClosing.length * 5 + 6;

  // Date location line on the right (ANBK format)
  doc.setFontSize(9.5);
  doc.text(
    `${school.kabupatenKota || '....................'}, ${record.hariTanggal}`,
    pageWidth - 18,
    y,
    { align: 'right' }
  );

  drawSignatureBlock(doc, y + 8, school);

  doc.save(`Berita-Acara-SICBT-${(record.mataPelajaran || 'Ujian').replace(/\s+/g, '-')}.pdf`);
}
