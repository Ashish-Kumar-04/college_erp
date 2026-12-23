import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export interface StudentPdfInput {
  schoolName: string;
  schoolCode: string;
  studentId: string;
  admissionNo: string;
  fullName: string;
  className: string;
  sectionName: string;
  rollNo: number | string;
  dateOfBirth: string;
  bloodGroup?: string | null;
  academicYear: string;
}

export async function generateStudentIdCardPdf(data: StudentPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // Credit-card landscape ratio (3.375 x 2.125 in -> 243 x 153 pt, scaled 1.5x for crisp print)
  const page = pdfDoc.addPage([364, 230]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Dark obsidian card theme
  page.drawRectangle({ x: 0, y: 0, width: 364, height: 230, color: rgb(0.04, 0.04, 0.06) });
  page.drawRectangle({ x: 0, y: 184, width: 364, height: 46, color: rgb(0.39, 0.4, 0.95) });

  page.drawText(data.schoolName.toUpperCase(), {
    x: 16,
    y: 205,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(`STUDENT IDENTITY CARD • AY ${data.academicYear}`, {
    x: 16,
    y: 191,
    size: 7.5,
    font: fontRegular,
    color: rgb(0.92, 0.93, 1),
  });

  page.drawText(data.fullName, {
    x: 18,
    y: 152,
    size: 15,
    font: fontBold,
    color: rgb(0.98, 0.98, 0.99),
  });

  const rows: [string, string][] = [
    ["Admission No", data.admissionNo],
    ["Class / Sec", `${data.className} - ${data.sectionName} (Roll ${data.rollNo})`],
    ["Date of Birth", data.dateOfBirth],
    ["Blood Group", data.bloodGroup || "N/A"],
  ];

  let y = 124;
  for (const [label, val] of rows) {
    page.drawText(`${label}:`, { x: 18, y, size: 8.5, font: fontRegular, color: rgb(0.63, 0.63, 0.7) });
    page.drawText(val, { x: 96, y, size: 9, font: fontBold, color: rgb(0.95, 0.95, 0.97) });
    y -= 20;
  }

  // Embed QR code for verification
  const qrPayload = JSON.stringify({
    school: data.schoolCode,
    adm: data.admissionNo,
    sid: data.studentId.slice(0, 8),
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    margin: 1,
    width: 140,
    color: { dark: "#09090B", light: "#FFFFFF" },
  });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawRectangle({ x: 256, y: 46, width: 90, height: 90, color: rgb(1, 1, 1) });
  page.drawImage(qrImg, { x: 260, y: 50, width: 82, height: 82 });

  page.drawText("Scan QR to verify enrollment", {
    x: 248,
    y: 34,
    size: 6.5,
    font: fontRegular,
    color: rgb(0.63, 0.63, 0.7),
  });

  page.drawText("Issued digitally by SchoolOS • Valid only with active enrollment", {
    x: 18,
    y: 14,
    size: 7,
    font: fontRegular,
    color: rgb(0.45, 0.45, 0.52),
  });

  return pdfDoc.save();
}

export async function generateCertificatePdf(
  type: "bonafide" | "tc",
  data: StudentPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Clean formal border
  page.drawRectangle({
    x: 32,
    y: 32,
    width: 531,
    height: 778,
    borderColor: rgb(0.39, 0.4, 0.95),
    borderWidth: 2,
  });

  page.drawText(data.schoolName.toUpperCase(), {
    x: 60,
    y: 750,
    size: 18,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.2),
  });

  const title = type === "bonafide" ? "BONAFIDE STUDENT CERTIFICATE" : "TRANSFER CERTIFICATE";
  page.drawText(title, {
    x: 60,
    y: 705,
    size: 14,
    font: fontBold,
    color: rgb(0.39, 0.4, 0.95),
  });

  const today = new Date().toISOString().slice(0, 10);
  const bodyLines =
    type === "bonafide"
      ? [
          `This is to certify that ${data.fullName} (Admission No: ${data.admissionNo})`,
          `is a bonafide student of ${data.schoolName}, currently enrolled in`,
          `${data.className} Section ${data.sectionName} (Roll No: ${data.rollNo}) for Academic Year ${data.academicYear}.`,
          "",
          `Date of Birth as per school admission register: ${data.dateOfBirth}.`,
          "",
          "Their conduct and attendance record during the period of study is satisfactory.",
        ]
      : [
          `This is to certify that ${data.fullName} (Admission No: ${data.admissionNo}),`,
          `Date of Birth ${data.dateOfBirth}, was a student of ${data.schoolName}`,
          `in ${data.className} Section ${data.sectionName} during Academic Year ${data.academicYear}.`,
          "",
          "All school dues have been cleared and this Transfer Certificate is issued",
          "for further academic admission.",
        ];

  let y = 650;
  for (const line of bodyLines) {
    page.drawText(line, { x: 60, y, size: 11.5, font: fontRegular, color: rgb(0.15, 0.15, 0.2) });
    y -= 22;
  }

  page.drawText(`Issued On: ${today}`, { x: 60, y: 160, size: 10, font: fontRegular, color: rgb(0.3, 0.3, 0.35) });
  page.drawText("Principal / Authorized Signatory", {
    x: 360,
    y: 160,
    size: 10,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.2),
  });

  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({ type, school: data.schoolCode, adm: data.admissionNo, date: today }),
    { margin: 1, width: 120 }
  );
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImg, { x: 60, y: 65, width: 72, height: 72 });
  page.drawText("Digitally verifiable via SchoolOS", { x: 142, y: 95, size: 8.5, font: fontRegular, color: rgb(0.45, 0.45, 0.5) });

  return pdfDoc.save();
}

export interface FeeReceiptPdfInput {
  schoolName: string;
  schoolCode: string;
  receiptNo: string;
  invoiceNo: string;
  invoiceTitle: string;
  studentName: string;
  admissionNo: string;
  amountPaise: number;
  currency: string;
  provider: string;
  paidAt: string;
  verificationHash: string;
}

export async function generateFeeReceiptPdf(data: FeeReceiptPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 420]); // A5 landscape receipt
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 24, y: 24, width: 547, height: 372, borderColor: rgb(0.39, 0.4, 0.95), borderWidth: 1.5 });
  page.drawRectangle({ x: 24, y: 340, width: 547, height: 56, color: rgb(0.06, 0.06, 0.1) });

  page.drawText(data.schoolName.toUpperCase(), { x: 40, y: 372, size: 14, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText(`OFFICIAL FEE RECEIPT • ${data.receiptNo}`, { x: 40, y: 353, size: 9, font: fontRegular, color: rgb(0.75, 0.78, 1) });

  const formattedAmount = `${data.currency} ${(data.amountPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const lines: [string, string][] = [
    ["Student", `${data.studentName} (${data.admissionNo})`],
    ["Invoice", `${data.invoiceNo} — ${data.invoiceTitle}`],
    ["Amount Paid", formattedAmount],
    ["Payment Mode", data.provider.toUpperCase()],
    ["Paid On", data.paidAt.slice(0, 10)],
    ["Verification", data.verificationHash.slice(0, 24)],
  ];

  let y = 300;
  for (const [label, val] of lines) {
    page.drawText(`${label}:`, { x: 40, y, size: 10, font: fontRegular, color: rgb(0.4, 0.4, 0.48) });
    page.drawText(val, { x: 165, y, size: 10.5, font: fontBold, color: rgb(0.1, 0.1, 0.15) });
    y -= 28;
  }

  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({ receipt: data.receiptNo, inv: data.invoiceNo, amt: data.amountPaise, hash: data.verificationHash.slice(0, 12) }),
    { margin: 1, width: 120 }
  );
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImg, { x: 455, y: 50, width: 88, height: 88 });
  page.drawText("Scan to verify receipt", { x: 454, y: 38, size: 7.5, font: fontRegular, color: rgb(0.4, 0.4, 0.48) });

  return pdfDoc.save();
}

export interface ReportCardPdfInput {
  schoolName: string;
  schoolCode: string;
  examName: string;
  studentName: string;
  admissionNo: string;
  classSection: string;
  subjects: Array<{ name: string; obtained: number; max: number; grade: string; isAbsent: boolean }>;
  totalObtained: number;
  maxTotal: number;
  percentage: number;
  overallGrade: string;
  remark?: string | null;
  verificationHash: string;
}

export async function generateReportCardPdf(data: ReportCardPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 28, y: 28, width: 539, height: 786, borderColor: rgb(0.39, 0.4, 0.95), borderWidth: 2 });
  page.drawRectangle({ x: 28, y: 742, width: 539, height: 72, color: rgb(0.06, 0.06, 0.1) });

  page.drawText(data.schoolName.toUpperCase(), { x: 48, y: 784, size: 16, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText(`OFFICIAL ACADEMIC REPORT CARD • ${data.examName}`, {
    x: 48,
    y: 760,
    size: 10,
    font: fontRegular,
    color: rgb(0.75, 0.78, 1),
  });

  page.drawText(`Student: ${data.studentName} (${data.admissionNo})`, {
    x: 48,
    y: 710,
    size: 11,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.15),
  });
  page.drawText(`Class / Section: ${data.classSection}`, {
    x: 48,
    y: 690,
    size: 10,
    font: fontRegular,
    color: rgb(0.3, 0.3, 0.38),
  });

  // Table header
  let y = 648;
  page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 22, color: rgb(0.93, 0.94, 0.98) });
  page.drawText("Subject", { x: 56, y, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page.drawText("Obtained", { x: 290, y, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page.drawText("Max", { x: 380, y, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page.drawText("Grade", { x: 465, y, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.2) });

  y -= 26;
  for (const s of data.subjects) {
    page.drawText(s.name, { x: 56, y, size: 9.5, font: fontRegular, color: rgb(0.15, 0.15, 0.2) });
    page.drawText(s.isAbsent ? "AB" : String(s.obtained), { x: 290, y, size: 9.5, font: fontRegular, color: rgb(0.15, 0.15, 0.2) });
    page.drawText(String(s.max), { x: 380, y, size: 9.5, font: fontRegular, color: rgb(0.15, 0.15, 0.2) });
    page.drawText(s.grade || "-", { x: 465, y, size: 9.5, font: fontBold, color: rgb(0.39, 0.4, 0.95) });
    y -= 22;
  }

  y -= 16;
  page.drawText(`Total: ${data.totalObtained} / ${data.maxTotal}  |  Percentage: ${data.percentage}%  |  Overall Grade: ${data.overallGrade}`, {
    x: 48,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.2),
  });

  if (data.remark) {
    page.drawText(`Class Teacher Remark: ${data.remark}`, { x: 48, y: y - 28, size: 9.5, font: fontRegular, color: rgb(0.25, 0.25, 0.32) });
  }

  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({ school: data.schoolCode, adm: data.admissionNo, exam: data.examName, pct: data.percentage, hash: data.verificationHash.slice(0, 12) }),
    { margin: 1, width: 120 }
  );
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImg, { x: 48, y: 56, width: 76, height: 76 });
  page.drawText("Verified Report Card • SchoolOS", { x: 134, y: 90, size: 8.5, font: fontRegular, color: rgb(0.4, 0.4, 0.48) });
  page.drawText("Principal Signature", { x: 410, y: 80, size: 9.5, font: fontBold, color: rgb(0.1, 0.1, 0.2) });

  return pdfDoc.save();
}
