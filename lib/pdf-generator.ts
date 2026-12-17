// Pure TypeScript PDF 1.4 generator supporting single & multi-page documents
function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export function generateMultiPagePdfBlob(pages: string[][]): Blob {
  const safePages = pages.length > 0 ? pages : [[""]];
  const objects: string[] = [];

  // 1: Catalog, 2: Pages, 3: Font Helvetica, 4: Font Helvetica-Bold
  const pageObjStart = 5;
  const pageIds: number[] = [];
  const pageAndContentObjs: string[] = [];

  safePages.forEach((lines, idx) => {
    const pageId = pageObjStart + idx * 2;
    const contentId = pageId + 1;
    pageIds.push(pageId);

    const cmds: string[] = ["BT", "/F2 12 Tf", "50 785 Td"];
    lines.forEach((line, lineIdx) => {
      if (lineIdx === 0) {
        cmds.push(`(${escapePdfText(line)}) Tj`);
        cmds.push("/F1 9.5 Tf");
        cmds.push("0 -18 Td");
      } else {
        cmds.push(`(${escapePdfText(line)}) Tj`);
        cmds.push("0 -13.5 Td");
      }
    });
    cmds.push("ET");
    const stream = cmds.join("\n");

    pageAndContentObjs.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>\nendobj\n`
    );
    pageAndContentObjs.push(
      `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>\nendobj\n`
  );
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  objects.push(...pageAndContentObjs);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function generateSimplePdfBlob(title: string, lines: string[]): Blob {
  return generateMultiPagePdfBlob([[title, "", ...lines]]);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface WorkOrderInvoiceData {
  ticketNo: string;
  tanggal: string;
  jamMulai?: string;
  kodeProperty: string;
  nomorUnit: string;
  pelapor: string;
  kodeKerja?: string;
  kodeVendor?: string;
  picTeknisi: string;
  deskripsi: string;
  qty?: number;
  satuan?: string;
  totalBiayaFormatted: string;
  statusBayar?: string;
}

function getJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 8 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = bytes[i + 1];
    // SOF0 (0xC0) or SOF2 (0xC2)
    if (marker === 0xc0 || marker === 0xc2) {
      const height = (bytes[i + 5] << 8) | bytes[i + 6];
      const width = (bytes[i + 7] << 8) | bytes[i + 8];
      return { width, height };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2) break;
    i += 2 + segLen;
  }
  return null;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = (text || "-").trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ["-"];
}

export function generateWorkOrderInvoicePdfBlob(
  data: WorkOrderInvoiceData,
  logoJpegBytes?: Uint8Array | null
): Blob {
  const encoder = new TextEncoder();
  const logoDims = logoJpegBytes ? getJpegDimensions(logoJpegBytes) : null;
  const hasLogo = Boolean(logoJpegBytes && logoDims && logoDims.width > 0 && logoDims.height > 0);

  const cmds: string[] = [];
  const drawText = (x: number, y: number, text: string, font: "F1" | "F2" = "F1", size = 10) => {
    cmds.push(`BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`);
  };
  const drawLine = (x1: number, y1: number, x2: number, y2: number, width = 0.75, gray = 0.75) => {
    cmds.push(`${width} w ${gray} G ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S 0 G`);
  };
  const drawRect = (x: number, y: number, w: number, h: number, fillGray?: number, strokeGray?: number) => {
    if (fillGray !== undefined && strokeGray !== undefined) {
      cmds.push(`${fillGray} g ${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B 0 g 0 G`);
    } else if (fillGray !== undefined) {
      cmds.push(`${fillGray} g ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 g`);
    } else if (strokeGray !== undefined) {
      cmds.push(`${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S 0 G`);
    }
  };

  // Header: Logo + Company Name + Invoice Title
  let textStartX = 50;
  if (hasLogo && logoDims) {
    const targetH = 44;
    const targetW = (logoDims.width / logoDims.height) * targetH;
    cmds.push(`q ${targetW.toFixed(2)} 0 0 ${targetH.toFixed(2)} 50 752 cm /Im1 Do Q`);
    textStartX = 50 + targetW + 12;
  }

  drawText(textStartX, 782, "FAMILIEN HAUS LIVING", "F2", 14);
  drawText(textStartX, 767, "Property Management & Maintenance Services", "F1", 9);
  drawText(textStartX, 755, "Dokumen Resmi Tagihan Work Order", "F1", 8.5);

  drawText(395, 782, "INVOICE WORK ORDER", "F2", 13);
  drawText(395, 767, `No. WO  : ${data.ticketNo}`, "F1", 9.5);
  drawText(395, 754, `Tanggal : ${data.tanggal} (${data.jamMulai || "10:00"})`, "F1", 9.5);

  drawLine(50, 740, 545, 740, 1.2, 0.2);

  // 2-Column Metadata
  drawRect(50, 648, 238, 78, 0.97, 0.85);
  drawText(60, 710, "DITAGIHKAN KEPADA / LOKASI", "F2", 8.5);
  drawText(60, 694, `Properti / Unit : ${data.kodeProperty} - ${data.nomorUnit}`, "F1", 9.5);
  drawText(60, 679, `Request By     : ${data.pelapor || "-"}`, "F1", 9.5);
  drawText(60, 664, `Jam Mulai      : ${data.jamMulai || "10:00"} WIB`, "F1", 9.5);

  drawRect(307, 648, 238, 78, 0.97, 0.85);
  drawText(317, 710, "DETAIL PEKERJAAN", "F2", 8.5);
  drawText(317, 694, `Kode Kerja   : ${data.kodeKerja || "Teknis"} (${data.kodeVendor || "Int"})`, "F1", 9.5);
  drawText(317, 679, `Petugas / PIC: ${data.picTeknisi || "-"}`, "F1", 9.5);
  drawText(317, 664, `Status Bayar : ${data.statusBayar || "Unpaid"}`, "F2", 9.5);

  // Table Header
  const tableTop = 626;
  drawRect(50, tableTop - 22, 495, 22, 0.92, 0.75);
  drawText(58, tableTop - 15, "NO", "F2", 9);
  drawText(90, tableTop - 15, "DESKRIPSI PEKERJAAN", "F2", 9);
  drawText(355, tableTop - 15, "QTY", "F2", 9);
  drawText(395, tableTop - 15, "SATUAN", "F2", 9);
  drawText(455, tableTop - 15, "TOTAL BIAYA", "F2", 9);

  // Table Row
  const descLines = wrapText(data.deskripsi, 44);
  const rowHeight = Math.max(36, descLines.length * 14 + 16);
  const rowBottom = tableTop - 22 - rowHeight;
  drawRect(50, rowBottom, 495, rowHeight, undefined, 0.8);

  drawText(60, tableTop - 38, "1", "F1", 9.5);
  descLines.forEach((line, idx) => {
    drawText(90, tableTop - 38 - idx * 14, line, "F1", 9.5);
  });
  drawText(358, tableTop - 38, String(data.qty || 1), "F1", 9.5);
  drawText(395, tableTop - 38, data.satuan || "Unit", "F1", 9.5);
  drawText(455, tableTop - 38, data.totalBiayaFormatted, "F2", 9.5);

  // Total Box
  const totalBoxTop = rowBottom - 16;
  drawRect(330, totalBoxTop - 28, 215, 28, 0.94, 0.65);
  drawText(340, totalBoxTop - 18, "TOTAL TAGIHAN", "F2", 9.5);
  drawText(445, totalBoxTop - 18, data.totalBiayaFormatted, "F2", 10.5);

  // Notes & Signatures
  const notesY = totalBoxTop - 62;
  drawText(50, notesY, "Catatan:", "F2", 9);
  drawText(50, notesY - 14, "- Mohon melakukan pembayaran sesuai nominal tagihan di atas.", "F1", 8.5);
  drawText(50, notesY - 26, "- Simpan invoice ini sebagai bukti sah transaksi Work Order Familien Haus Living.", "F1", 8.5);

  const sigY = 120;
  drawText(75, sigY + 48, "Disiapkan Oleh,", "F1", 9);
  drawLine(60, sigY, 195, sigY, 0.75, 0.4);
  drawText(75, sigY - 14, "Admin / Finance", "F2", 9);

  drawText(405, sigY + 48, "Petugas / Teknisi,", "F1", 9);
  drawLine(385, sigY, 525, sigY, 0.75, 0.4);
  drawText(405, sigY - 14, data.picTeknisi || "PIC Teknisi", "F2", 9);

  drawLine(50, 62, 545, 62, 0.5, 0.8);
  drawText(50, 48, "Familien Haus Living - Generated automatically by System", "F1", 8);

  const streamStr = cmds.join("\n");
  const streamBytes = encoder.encode(streamStr);

  const xObjectRes = hasLogo ? " /XObject << /Im1 6 0 R >>" : "";
  const obj1 = encoder.encode("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const obj2 = encoder.encode("2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n");
  const obj3 = encoder.encode("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  const obj4 = encoder.encode("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  const obj5 = encoder.encode(
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 7 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectRes} >> >>\nendobj\n`
  );

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let totalLen = 0;

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    totalLen += b.length;
  };

  pushBytes(encoder.encode("%PDF-1.4\n"));
  [obj1, obj2, obj3, obj4, obj5].forEach((obj) => {
    offsets.push(totalLen);
    pushBytes(obj);
  });

  if (hasLogo && logoJpegBytes && logoDims) {
    offsets.push(totalLen);
    pushBytes(
      encoder.encode(
        `6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logoDims.width} /Height ${logoDims.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoJpegBytes.length} >>\nstream\n`
      )
    );
    pushBytes(logoJpegBytes);
    pushBytes(encoder.encode("\nendstream\nendobj\n"));
  }

  offsets.push(totalLen);
  const contentId = hasLogo ? 7 : 6;
  // Note: obj5 references /Contents 7 0 R when hasLogo, so if !hasLogo we should reference 6 0 R
  if (!hasLogo) {
    // Replace obj5 in chunks[5] with /Contents 6 0 R
    chunks[5] = encoder.encode(
      `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 6 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>\nendobj\n`
    );
    // Recalculate totalLen and offsets[5] is unchanged, only obj5 length changed:
    totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    offsets[offsets.length - 1] = totalLen;
  }

  pushBytes(encoder.encode(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`));
  pushBytes(streamBytes);
  pushBytes(encoder.encode("\nendstream\nendobj\n"));

  const xrefOffset = totalLen;
  const objCount = offsets.length;
  let xref = `xref\n0 ${objCount}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushBytes(encoder.encode(xref));

  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

export interface FinanceInvoicePdfData {
  nomorInvoice: string;
  tanggalInvoice: string;
  jatuhTempo: string;
  kodeProperty: string;
  nomorProperty: string;
  namaPenghuni: string;
  deskripsi: string;
  jumlahPeriode: number;
  sewaFormatted: string;
  depositFormatted: string;
  totalTagihanFormatted: string;
  dpFormatted: string;
  fullPaymentFormatted: string;
  terbayarFormatted: string;
  sisaFormatted: string;
  status: string;
}

export function generateFinanceInvoicePdfBlob(
  data: FinanceInvoicePdfData,
  logoJpegBytes?: Uint8Array | null
): Blob {
  const encoder = new TextEncoder();
  const logoDims = logoJpegBytes ? getJpegDimensions(logoJpegBytes) : null;
  const hasLogo = Boolean(logoJpegBytes && logoDims && logoDims.width > 0 && logoDims.height > 0);

  const cmds: string[] = [];
  const drawText = (
    x: number,
    y: number,
    text: string,
    font: "F1" | "F2" = "F1",
    size = 10,
    rgb: [number, number, number] = [0.1, 0.1, 0.1]
  ) => {
    cmds.push(
      `${rgb[0]} ${rgb[1]} ${rgb[2]} rg BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET 0 0 0 rg`
    );
  };
  const drawLine = (x1: number, y1: number, x2: number, y2: number, width = 0.75, gray = 0.8) => {
    cmds.push(`${width} w ${gray} G ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S 0 G`);
  };
  const drawColorRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeGray?: number
  ) => {
    if (fillRgb && strokeGray !== undefined) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B 0 0 0 rg 0 G`
      );
    } else if (fillRgb) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 0 0 rg`
      );
    } else if (strokeGray !== undefined) {
      cmds.push(`${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S 0 G`);
    }
  };

  // Top Navy Header Banner
  drawColorRect(0, 742, 595, 100, [0.118, 0.161, 0.231]);
  // Gold Accent Strip
  drawColorRect(0, 737, 595, 5, [0.961, 0.69, 0.078]);

  let textStartX = 45;
  if (hasLogo && logoDims) {
    const targetH = 50;
    const targetW = (logoDims.width / logoDims.height) * targetH;
    cmds.push(`q ${targetW.toFixed(2)} 0 0 ${targetH.toFixed(2)} 45 766 cm /Im1 Do Q`);
    textStartX = 45 + targetW + 14;
  }

  drawText(textStartX, 798, "FAMILIEN HAUS LIVING", "F2", 15, [1, 1, 1]);
  drawText(textStartX, 782, "Property Management & Living Services", "F1", 9, [0.82, 0.85, 0.9]);
  drawText(textStartX, 769, "Official Rental & Deposit Invoice", "F1", 8.5, [0.961, 0.69, 0.078]);

  drawText(415, 798, "INVOICE", "F2", 20, [0.961, 0.69, 0.078]);
  drawText(415, 780, `No : ${data.nomorInvoice}`, "F2", 10, [1, 1, 1]);
  drawText(415, 766, `Status : ${data.status.toUpperCase()}`, "F2", 9, [0.82, 0.95, 0.85]);

  // 2-Column Metadata Cards
  drawColorRect(45, 634, 244, 84, [0.975, 0.98, 0.99], 0.85);
  drawText(57, 702, "DITAGIHKAN KEPADA", "F2", 8.5, [0.35, 0.4, 0.5]);
  drawText(57, 685, data.namaPenghuni || "-", "F2", 11, [0.1, 0.1, 0.1]);
  drawText(57, 669, `Properti : ${data.kodeProperty}`, "F1", 9.5, [0.25, 0.25, 0.25]);
  drawText(57, 654, `No. Unit : ${data.nomorProperty}`, "F1", 9.5, [0.25, 0.25, 0.25]);

  drawColorRect(306, 634, 244, 84, [0.975, 0.98, 0.99], 0.85);
  drawText(318, 702, "DETAIL TANGGAL", "F2", 8.5, [0.35, 0.4, 0.5]);
  drawText(318, 685, `Tanggal Invoice : ${data.tanggalInvoice}`, "F1", 9.5, [0.15, 0.15, 0.15]);
  drawText(318, 669, `Jatuh Tempo     : ${data.jatuhTempo}`, "F2", 9.5, [0.75, 0.15, 0.15]);
  drawText(318, 654, `Periode Sewa    : ${data.jumlahPeriode} Periode`, "F1", 9.5, [0.25, 0.25, 0.25]);

  // Itemized Table Header
  const tableTop = 612;
  drawColorRect(45, tableTop - 24, 505, 24, [0.118, 0.161, 0.231]);
  drawText(55, tableTop - 16, "NO", "F2", 9, [1, 1, 1]);
  drawText(90, tableTop - 16, "RINCIAN TAGIHAN", "F2", 9, [1, 1, 1]);
  drawText(365, tableTop - 16, "QTY", "F2", 9, [1, 1, 1]);
  drawText(435, tableTop - 16, "JUMLAH", "F2", 9, [1, 1, 1]);

  // Row 1: Sewa
  const r1Bottom = tableTop - 54;
  drawColorRect(45, r1Bottom, 505, 30, [1, 1, 1], 0.85);
  drawText(58, tableTop - 42, "1", "F1", 9.5);
  drawText(90, tableTop - 42, `Biaya Sewa Unit ${data.kodeProperty} - ${data.nomorProperty}`, "F1", 9.5);
  drawText(368, tableTop - 42, `${data.jumlahPeriode}x`, "F1", 9.5);
  drawText(435, tableTop - 42, data.sewaFormatted, "F2", 9.5);

  // Row 2: Deposit
  const r2Bottom = r1Bottom - 30;
  drawColorRect(45, r2Bottom, 505, 30, [0.985, 0.985, 0.99], 0.85);
  drawText(58, r1Bottom - 18, "2", "F1", 9.5);
  drawText(90, r1Bottom - 18, "Uang Jaminan (Deposit Termin 1 & Termin 2)", "F1", 9.5);
  drawText(368, r1Bottom - 18, "1x", "F1", 9.5);
  drawText(435, r1Bottom - 18, data.depositFormatted, "F2", 9.5);

  // Payment Summary Box (Bottom Right)
  const boxTop = r2Bottom - 18;
  drawColorRect(295, boxTop - 112, 255, 112, [0.975, 0.98, 0.99], 0.75);
  drawText(308, boxTop - 20, "Total Tagihan", "F1", 9.5, [0.2, 0.2, 0.2]);
  drawText(435, boxTop - 20, data.totalTagihanFormatted, "F2", 9.5, [0.1, 0.1, 0.1]);

  drawText(308, boxTop - 38, "Down Payment (DP)", "F1", 9.5, [0.2, 0.2, 0.2]);
  drawText(435, boxTop - 38, data.dpFormatted, "F1", 9.5, [0.08, 0.45, 0.25]);

  drawText(308, boxTop - 56, "Full Payment", "F1", 9.5, [0.2, 0.2, 0.2]);
  drawText(435, boxTop - 56, data.fullPaymentFormatted, "F1", 9.5, [0.08, 0.45, 0.25]);

  drawLine(305, boxTop - 66, 540, boxTop - 66, 0.6, 0.75);
  drawText(308, boxTop - 80, "Sudah Terbayar", "F2", 9.5, [0.08, 0.45, 0.25]);
  drawText(435, boxTop - 80, data.terbayarFormatted, "F2", 9.5, [0.08, 0.45, 0.25]);

  // Highlighted Sisa Tagihan Bar
  drawColorRect(295, boxTop - 112, 255, 24, [0.118, 0.161, 0.231]);
  drawText(308, boxTop - 103, "SISA TAGIHAN", "F2", 10, [0.961, 0.69, 0.078]);
  drawText(435, boxTop - 103, data.sisaFormatted, "F2", 10.5, [1, 1, 1]);

  // Notes & Signature
  const notesY = boxTop - 140;
  drawText(45, notesY, "Catatan Pembayaran:", "F2", 9, [0.15, 0.15, 0.15]);
  drawText(45, notesY - 14, "- Mohon lakukan pelunasan sebelum tanggal jatuh tempo yang tertera.", "F1", 8.5, [0.35, 0.35, 0.35]);
  drawText(45, notesY - 26, "- Simpan dokumen invoice ini sebagai bukti transaksi resmi Familien Haus Living.", "F1", 8.5, [0.35, 0.35, 0.35]);

  const sigY = 105;
  drawText(75, sigY + 46, "Disiapkan Oleh,", "F1", 9, [0.3, 0.3, 0.3]);
  drawLine(55, sigY, 195, sigY, 0.75, 0.5);
  drawText(78, sigY - 14, "Admin / Finance", "F2", 9, [0.15, 0.15, 0.15]);

  drawLine(45, 58, 550, 58, 0.5, 0.85);
  drawText(45, 44, "Familien Haus Living - Official System Generated Invoice", "F1", 8, [0.5, 0.5, 0.5]);

  const streamStr = cmds.join("\n");
  const streamBytes = encoder.encode(streamStr);

  const xObjectRes = hasLogo ? " /XObject << /Im1 6 0 R >>" : "";
  const obj1 = encoder.encode("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const obj2 = encoder.encode("2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n");
  const obj3 = encoder.encode("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  const obj4 = encoder.encode("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  const obj5 = encoder.encode(
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${hasLogo ? 7 : 6} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectRes} >> >>\nendobj\n`
  );

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let totalLen = 0;
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    totalLen += b.length;
  };

  pushBytes(encoder.encode("%PDF-1.4\n"));
  [obj1, obj2, obj3, obj4, obj5].forEach((obj) => {
    offsets.push(totalLen);
    pushBytes(obj);
  });

  if (hasLogo && logoJpegBytes && logoDims) {
    offsets.push(totalLen);
    pushBytes(
      encoder.encode(
        `6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logoDims.width} /Height ${logoDims.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoJpegBytes.length} >>\nstream\n`
      )
    );
    pushBytes(logoJpegBytes);
    pushBytes(encoder.encode("\nendstream\nendobj\n"));
  }

  offsets.push(totalLen);
  const contentId = hasLogo ? 7 : 6;
  pushBytes(encoder.encode(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`));
  pushBytes(streamBytes);
  pushBytes(encoder.encode("\nendstream\nendobj\n"));

  const xrefOffset = totalLen;
  const objCount = offsets.length;
  let xref = `xref\n0 ${objCount}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushBytes(encoder.encode(xref));

  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

export interface RfdPdfData {
  namaTenant: string;
  kodeProperty: string;
  nomorProperty: string;
  periodeSewa: string;
  checkOutDate: string;
  bankAccount: string;
  nameAccount: string;
  t1Formatted: string;
  t1Date: string;
  t2Formatted: string;
  t2Date: string;
  totalDepositFormatted: string;
  potonganFormatted: string;
  catatanPotongan: string;
  netRefundFormatted: string;
  statusRfd: string;
}

export function generateRfdPdfBlob(
  data: RfdPdfData,
  logoJpegBytes?: Uint8Array | null
): Blob {
  const encoder = new TextEncoder();
  const logoDims = logoJpegBytes ? getJpegDimensions(logoJpegBytes) : null;
  const hasLogo = Boolean(logoJpegBytes && logoDims && logoDims.width > 0 && logoDims.height > 0);

  const cmds: string[] = [];
  const drawText = (
    x: number,
    y: number,
    text: string,
    font: "F1" | "F2" = "F1",
    size = 10,
    rgb: [number, number, number] = [0.1, 0.1, 0.1]
  ) => {
    cmds.push(
      `${rgb[0]} ${rgb[1]} ${rgb[2]} rg BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET 0 0 0 rg`
    );
  };
  const drawLine = (x1: number, y1: number, x2: number, y2: number, width = 0.75, gray = 0.8) => {
    cmds.push(`${width} w ${gray} G ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S 0 G`);
  };
  const drawColorRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeGray?: number
  ) => {
    if (fillRgb && strokeGray !== undefined) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B 0 0 0 rg 0 G`
      );
    } else if (fillRgb) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 0 0 rg`
      );
    } else if (strokeGray !== undefined) {
      cmds.push(`${strokeGray} G 0.75 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S 0 G`);
    }
  };

  // Navy Header + Gold Accent
  drawColorRect(0, 742, 595, 100, [0.118, 0.161, 0.231]);
  drawColorRect(0, 737, 595, 5, [0.961, 0.69, 0.078]);

  let textStartX = 45;
  if (hasLogo && logoDims) {
    const targetH = 50;
    const targetW = (logoDims.width / logoDims.height) * targetH;
    cmds.push(`q ${targetW.toFixed(2)} 0 0 ${targetH.toFixed(2)} 45 766 cm /Im1 Do Q`);
    textStartX = 45 + targetW + 14;
  }

  drawText(textStartX, 798, "FAMILIEN HAUS LIVING", "F2", 15, [1, 1, 1]);
  drawText(textStartX, 782, "Property Management & Living Services", "F1", 9, [0.82, 0.85, 0.9]);
  drawText(textStartX, 769, "Rincian Pengembalian Deposit (RFD)", "F1", 8.5, [0.961, 0.69, 0.078]);

  drawText(395, 798, "REFUND DEPOSIT", "F2", 16, [0.961, 0.69, 0.078]);
  drawText(395, 780, `Check-Out : ${data.checkOutDate}`, "F1", 9.5, [1, 1, 1]);
  drawText(395, 766, `Status    : ${data.statusRfd.toUpperCase()}`, "F2", 9, [0.82, 0.95, 0.85]);

  // 2-Column Metadata
  drawColorRect(45, 634, 244, 84, [0.975, 0.98, 0.99], 0.85);
  drawText(57, 702, "DATA PENGHUNI & UNIT", "F2", 8.5, [0.35, 0.4, 0.5]);
  drawText(57, 685, data.namaTenant || "-", "F2", 11, [0.1, 0.1, 0.1]);
  drawText(57, 669, `Unit    : ${data.kodeProperty} - ${data.nomorProperty}`, "F1", 9.5, [0.25, 0.25, 0.25]);
  drawText(57, 654, `Periode : ${data.periodeSewa}`, "F1", 9, [0.25, 0.25, 0.25]);

  drawColorRect(306, 634, 244, 84, [0.975, 0.98, 0.99], 0.85);
  drawText(318, 702, "REKENING TUJUAN REFUND", "F2", 8.5, [0.35, 0.4, 0.5]);
  drawText(318, 685, data.nameAccount || data.namaTenant || "-", "F2", 10.5, [0.1, 0.1, 0.1]);
  drawText(318, 669, `No. Rek / Bank : ${data.bankAccount || "-"}`, "F1", 9.5, [0.2, 0.2, 0.2]);
  drawText(318, 654, `Status RFD     : ${data.statusRfd}`, "F2", 9.5, [0.08, 0.45, 0.25]);

  // Table Header
  const tableTop = 612;
  drawColorRect(45, tableTop - 24, 505, 24, [0.118, 0.161, 0.231]);
  drawText(55, tableTop - 16, "NO", "F2", 9, [1, 1, 1]);
  drawText(90, tableTop - 16, "KOMPONEN DEPOSIT & POTONGAN", "F2", 9, [1, 1, 1]);
  drawText(335, tableTop - 16, "TANGGAL / KET", "F2", 9, [1, 1, 1]);
  drawText(445, tableTop - 16, "NOMINAL", "F2", 9, [1, 1, 1]);

  // Row 1: Deposit Term 1
  const r1Bottom = tableTop - 52;
  drawColorRect(45, r1Bottom, 505, 28, [1, 1, 1], 0.85);
  drawText(58, tableTop - 40, "1", "F1", 9.5);
  drawText(90, tableTop - 40, "Deposit Sewa Termin 1", "F1", 9.5);
  drawText(335, tableTop - 40, data.t1Date || "-", "F1", 9);
  drawText(445, tableTop - 40, data.t1Formatted, "F2", 9.5);

  // Row 2: Deposit Term 2
  const r2Bottom = r1Bottom - 28;
  drawColorRect(45, r2Bottom, 505, 28, [0.985, 0.985, 0.99], 0.85);
  drawText(58, r1Bottom - 16, "2", "F1", 9.5);
  drawText(90, r1Bottom - 16, "Deposit Sewa Termin 2", "F1", 9.5);
  drawText(335, r1Bottom - 16, data.t2Date || "-", "F1", 9);
  drawText(445, r1Bottom - 16, data.t2Formatted, "F2", 9.5);

  // Row 3: Potongan
  const r3Bottom = r2Bottom - 32;
  drawColorRect(45, r3Bottom, 505, 32, [1, 0.97, 0.97], 0.85);
  drawText(58, r2Bottom - 18, "3", "F1", 9.5);
  drawText(90, r2Bottom - 18, "Potongan Kerusakan / Denda / Tunggakan", "F1", 9.5, [0.7, 0.15, 0.15]);
  drawText(335, r2Bottom - 18, (data.catatanPotongan || "Tidak ada").slice(0, 22), "F1", 8.5, [0.35, 0.35, 0.35]);
  drawText(445, r2Bottom - 18, `- ${data.potonganFormatted}`, "F2", 9.5, [0.75, 0.15, 0.15]);

  // Summary Box
  const boxTop = r3Bottom - 18;
  drawColorRect(295, boxTop - 82, 255, 82, [0.975, 0.98, 0.99], 0.75);
  drawText(308, boxTop - 20, "Total Deposit Masuk", "F1", 9.5, [0.2, 0.2, 0.2]);
  drawText(440, boxTop - 20, data.totalDepositFormatted, "F2", 9.5, [0.1, 0.1, 0.1]);
  drawText(308, boxTop - 38, "Total Potongan", "F1", 9.5, [0.75, 0.15, 0.15]);
  drawText(440, boxTop - 38, `- ${data.potonganFormatted}`, "F2", 9.5, [0.75, 0.15, 0.15]);

  drawColorRect(295, boxTop - 82, 255, 26, [0.118, 0.161, 0.231]);
  drawText(308, boxTop - 72, "SISA REFUND (NET)", "F2", 10, [0.961, 0.69, 0.078]);
  drawText(440, boxTop - 72, data.netRefundFormatted, "F2", 10.5, [1, 1, 1]);

  // Signatures
  const sigY = 105;
  drawText(75, sigY + 46, "Disiapkan Oleh,", "F1", 9, [0.3, 0.3, 0.3]);
  drawLine(55, sigY, 195, sigY, 0.75, 0.5);
  drawText(78, sigY - 14, "Admin / Finance", "F2", 9, [0.15, 0.15, 0.15]);

  drawText(415, sigY + 46, "Diterima Oleh,", "F1", 9, [0.3, 0.3, 0.3]);
  drawLine(385, sigY, 525, sigY, 0.75, 0.5);
  drawText(415, sigY - 14, data.namaTenant || "Tenant", "F2", 9, [0.15, 0.15, 0.15]);

  drawLine(45, 58, 550, 58, 0.5, 0.85);
  drawText(45, 44, "Familien Haus Living - Official Refund Deposit Document", "F1", 8, [0.5, 0.5, 0.5]);

  const streamStr = cmds.join("\n");
  const streamBytes = encoder.encode(streamStr);

  const xObjectRes = hasLogo ? " /XObject << /Im1 6 0 R >>" : "";
  const obj1 = encoder.encode("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const obj2 = encoder.encode("2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n");
  const obj3 = encoder.encode("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  const obj4 = encoder.encode("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  const obj5 = encoder.encode(
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${hasLogo ? 7 : 6} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectRes} >> >>\nendobj\n`
  );

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let totalLen = 0;
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    totalLen += b.length;
  };

  pushBytes(encoder.encode("%PDF-1.4\n"));
  [obj1, obj2, obj3, obj4, obj5].forEach((obj) => {
    offsets.push(totalLen);
    pushBytes(obj);
  });

  if (hasLogo && logoJpegBytes && logoDims) {
    offsets.push(totalLen);
    pushBytes(
      encoder.encode(
        `6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logoDims.width} /Height ${logoDims.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoJpegBytes.length} >>\nstream\n`
      )
    );
    pushBytes(logoJpegBytes);
    pushBytes(encoder.encode("\nendstream\nendobj\n"));
  }

  offsets.push(totalLen);
  const contentId = hasLogo ? 7 : 6;
  pushBytes(encoder.encode(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`));
  pushBytes(streamBytes);
  pushBytes(encoder.encode("\nendstream\nendobj\n"));

  const xrefOffset = totalLen;
  const objCount = offsets.length;
  let xref = `xref\n0 ${objCount}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushBytes(encoder.encode(xref));

  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

export interface RspPdfData {
  tanggalTerbit: string;
  periodeBulan: string;
  statusProperti: string;
  namaApartemen: string;
  nomorUnit: string;
  namaPemilik: string;
  emailOwner: string;
  whatsappOwner: string;
  bank: string;
  nomorRekening: string;
  namaPemilikRekening: string;
  statusPembayaran: string;
  periodeKerjasama: string;
  jenisKerjasama: string;
  jangkaWaktuKerjasama: string;
  kerjasamaBulanKe: string;
  namaTenant: string;
  jangkaWaktuSewa: string;
  sistemPembayaran: string;
  sewaBulanKe: string;
  periodeSewaRange: string;
  pendapatanBrutoFormatted: string;
  iplFormatted: string;
  managementFeePct: string;
  managementFeeFormatted: string;
  potonganLainFormatted: string;
  totalPengeluaranFormatted: string;
  totalNetFormatted: string;
  catatan: string;
}

export function generateRspPdfBlob(
  data: RspPdfData,
  logoJpegBytes?: Uint8Array | null
): Blob {
  const esc = (s: string) =>
    s
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const cmds: string[] = [];
  const hasLogo = Boolean(logoJpegBytes && logoJpegBytes.length > 0);
  const logoDims = hasLogo && logoJpegBytes ? getJpegDimensions(logoJpegBytes) : { width: 1, height: 1 };

  const setFill = (r: number, g: number, b: number) =>
    cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
  const setStroke = (r: number, g: number, b: number) =>
    cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
  const drawRect = (x: number, y: number, w: number, h: number, fill = true, stroke = false) => {
    cmds.push(`${x} ${y} ${w} ${h} re ${fill && stroke ? "B" : fill ? "f" : "S"}`);
  };
  const drawLine = (x1: number, y1: number, x2: number, y2: number, lw = 0.6) => {
    cmds.push(`${lw} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const drawText = (
    x: number,
    y: number,
    text: string,
    font: "F1" | "F2" = "F1",
    size = 10,
    color: [number, number, number] = [0.1, 0.1, 0.1]
  ) => {
    setFill(color[0], color[1], color[2]);
    cmds.push(`BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc(text)}) Tj ET`);
  };

  // Top Header Banner (Navy)
  setFill(0.118, 0.161, 0.231);
  drawRect(45, 742, 505, 58, true, false);
  setFill(0.961, 0.69, 0.078);
  drawRect(45, 738, 505, 4, true, false);

  if (hasLogo) {
    cmds.push("q 38 0 0 38 57 752 cm /Im1 Do Q");
  }
  const tx = hasLogo ? 105 : 57;
  drawText(tx, 777, "REPORT STATUS PROPERTI (RSP)", "F2", 14, [1, 1, 1]);
  drawText(tx, 762, `FAMILIEN HAUS LIVING  |  RSP - ${data.periodeBulan.toUpperCase()}`, "F1", 8.5, [0.961, 0.69, 0.078]);
  drawText(405, 777, `Terbit: ${data.tanggalTerbit}`, "F1", 8.5, [0.85, 0.88, 0.93]);
  drawText(405, 762, `Status: ${data.statusProperti}`, "F2", 9, [0.82, 0.95, 0.85]);

  // Two Columns Info Cards (Properti & Owner | Distribusi Sewa Properti)
  setFill(0.973, 0.976, 0.984);
  setStroke(0.85, 0.87, 0.9);
  drawRect(45, 578, 248, 148, true, true);
  drawRect(302, 578, 248, 148, true, true);

  drawText(55, 712, "DATA PROPERTI & PEMILIK", "F2", 8.5, [0.118, 0.161, 0.231]);
  drawLine(55, 707, 283, 707, 0.5);
  const leftRows: [string, string][] = [
    ["Apartemen", data.namaApartemen.slice(0, 26)],
    ["Nomor Unit", data.nomorUnit],
    ["Pemilik (PPJB)", data.namaPemilik.slice(0, 24)],
    ["Email", (data.emailOwner || "-").slice(0, 26)],
    ["Whatsapp", data.whatsappOwner || "-"],
    ["Penyewa", (data.namaTenant || "-").slice(0, 24)],
    ["Sewa", `${data.jangkaWaktuSewa} (${data.sistemPembayaran})`],
    ["Bulan Ke-", data.sewaBulanKe || "-"],
  ];
  leftRows.forEach(([k, v], i) => {
    const yy = 694 - i * 14.5;
    drawText(55, yy, k, "F1", 8, [0.42, 0.45, 0.5]);
    drawText(125, yy, `: ${v}`, "F2", 8, [0.1, 0.1, 0.1]);
  });

  drawText(312, 712, "DISTRIBUSI SEWA PROPERTI (DSP)", "F2", 8.5, [0.118, 0.161, 0.231]);
  drawLine(312, 707, 540, 707, 0.5);
  const rightRows: [string, string][] = [
    ["Bank", data.bank || "-"],
    ["No. Rekening", data.nomorRekening || "-"],
    ["Pemilik Rek.", (data.namaPemilikRekening || data.namaPemilik).slice(0, 23)],
    ["Status Bayar", data.statusPembayaran],
    ["Periode KS", (data.periodeKerjasama || "-").slice(0, 24)],
    ["Jenis KS", (data.jenisKerjasama || "-").slice(0, 24)],
    ["Jangka Waktu", data.jangkaWaktuKerjasama || "-"],
    ["KS Bulan Ke-", data.kerjasamaBulanKe || "-"],
  ];
  rightRows.forEach(([k, v], i) => {
    const yy = 694 - i * 14.5;
    drawText(312, yy, k, "F1", 8, [0.42, 0.45, 0.5]);
    drawText(384, yy, `: ${v}`, "F2", 8, [0.1, 0.1, 0.1]);
  });

  // PENDAPATAN Table
  const incTop = 556;
  setFill(0.118, 0.161, 0.231);
  drawRect(45, incTop - 20, 505, 20, true, false);
  drawText(55, incTop - 13, "PENDAPATAN SEWA", "F2", 8.5, [1, 1, 1]);
  drawText(260, incTop - 13, "PERIODE", "F2", 8.5, [1, 1, 1]);
  drawText(455, incTop - 13, "NILAI", "F2", 8.5, [1, 1, 1]);

  setFill(1, 1, 1);
  setStroke(0.85, 0.87, 0.9);
  drawRect(45, incTop - 44, 505, 24, true, true);
  drawText(55, incTop - 35, "Sewa Unit Bulanan (1 Bulan)", "F1", 9);
  drawText(260, incTop - 35, (data.periodeSewaRange || data.periodeBulan).slice(0, 30), "F1", 8.5, [0.3, 0.35, 0.4]);
  drawText(455, incTop - 35, data.pendapatanBrutoFormatted, "F2", 9.5);

  // PENGELUARAN / POTONGAN Table
  const expTop = 492;
  setFill(0.118, 0.161, 0.231);
  drawRect(45, expTop - 20, 505, 20, true, false);
  drawText(55, expTop - 13, "PENGELUARAN / POTONGAN", "F2", 8.5, [1, 1, 1]);
  drawText(340, expTop - 13, "STATUS", "F2", 8.5, [1, 1, 1]);
  drawText(455, expTop - 13, "NILAI", "F2", 8.5, [1, 1, 1]);

  const expRows: [string, string, string][] = [
    ["1. IPL Bulanan Unit", "Lunas", data.iplFormatted],
    [`2. Pengelolaan & Pemasaran (${data.managementFeePct}%)`, "Lunas", data.managementFeeFormatted],
    ["3. Perbaikan / Maintenance & Lainnya", "Lunas", data.potonganLainFormatted],
  ];
  expRows.forEach(([label, st, val], idx) => {
    const ry = expTop - 42 - idx * 22;
    setFill(idx % 2 === 0 ? 1 : 0.98, idx % 2 === 0 ? 1 : 0.985, idx % 2 === 0 ? 1 : 0.99);
    setStroke(0.88, 0.9, 0.93);
    drawRect(45, ry, 505, 22, true, true);
    drawText(55, ry + 7, label, "F1", 9);
    drawText(340, ry + 7, st, "F2", 8.5, [0.08, 0.48, 0.25]);
    drawText(455, ry + 7, val, "F2", 9);
  });

  // Totals Summary Box
  const totY = expTop - 120;
  setFill(0.95, 0.97, 0.95);
  setStroke(0.75, 0.85, 0.78);
  drawRect(45, totY - 52, 505, 58, true, true);
  drawText(55, totY - 12, "Total Pendapatan Sewa Bruto", "F1", 9, [0.3, 0.33, 0.38]);
  drawText(455, totY - 12, data.pendapatanBrutoFormatted, "F2", 9.5);
  drawText(55, totY - 27, "Total Pengeluaran / Potongan", "F1", 9, [0.7, 0.15, 0.15]);
  drawText(455, totY - 27, `- ${data.totalPengeluaranFormatted}`, "F2", 9.5, [0.7, 0.15, 0.15]);
  drawLine(55, totY - 34, 540, totY - 34, 0.7);
  drawText(55, totY - 46, "TOTAL PENDAPATAN NET (TRANSFER KE OWNER)", "F2", 10, [0.05, 0.38, 0.2]);
  drawText(455, totY - 46, data.totalNetFormatted, "F2", 11, [0.05, 0.38, 0.2]);

  // Catatan & Disclaimer
  if (data.catatan) {
    drawText(45, totY - 72, `Catatan: ${data.catatan.slice(0, 85)}`, "F1", 8.5, [0.3, 0.33, 0.38]);
  }
  drawText(45, 178, "DISCLAIMER:", "F2", 8.5, [0.118, 0.161, 0.231]);
  const disclaimers = [
    "1. Apabila ada ketidaksesuaian pada laporan, Pemilik dapat memberitahukan paling lambat 7 hari dari tanggal terbit laporan.",
    "2. Dalam hal tidak ada klaim dalam waktu tersebut, para pihak menyatakan setiap informasi pada laporan ini adalah benar.",
    "3. DSP & RSP dilakukan setiap akhir pekan sesuai JTPS unit (jika JTPS hari Minggu, dilakukan akhir pekan berikutnya).",
  ];
  disclaimers.forEach((line, i) => {
    drawText(45, 163 - i * 13, line, "F1", 7.8, [0.38, 0.42, 0.47]);
  });

  drawLine(45, 112, 550, 112, 0.5);
  drawText(45, 98, "Dokumen Report Status Properti (RSP) ini dibuat otomatis oleh sistem Familien Haus Living.", "F1", 8, [0.45, 0.48, 0.52]);

  const contentStream = cmds.join("\n");
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(contentStream);
  const chunks: Uint8Array[] = [];
  let totalLen = 0;
  const offsets: number[] = [0];

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    totalLen += bytes.length;
  };
  const pushStr = (str: string) => {
    offsets.push(totalLen);
    pushBytes(encoder.encode(str));
  };

  pushBytes(encoder.encode("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  const resFont = "/Font << /F1 4 0 R /F2 5 0 R >>";
  const resImg = hasLogo ? " /XObject << /Im1 6 0 R >>" : "";
  const contentRef = hasLogo ? 7 : 6;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << ${resFont}${resImg} >> /Contents ${contentRef} 0 R >>\nendobj\n`
  );
  pushStr("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  pushStr("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  if (hasLogo && logoJpegBytes && logoDims) {
    offsets.push(totalLen);
    pushBytes(
      encoder.encode(
        `6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logoDims.width} /Height ${logoDims.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoJpegBytes.length} >>\nstream\n`
      )
    );
    pushBytes(logoJpegBytes);
    pushBytes(encoder.encode("\nendstream\nendobj\n"));
  }

  offsets.push(totalLen);
  const contentId = hasLogo ? 7 : 6;
  pushBytes(encoder.encode(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`));
  pushBytes(streamBytes);
  pushBytes(encoder.encode("\nendstream\nendobj\n"));

  const xrefOffset = totalLen;
  const objCount = offsets.length;
  let xref = `xref\n0 ${objCount}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushBytes(encoder.encode(xref));

  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return new Blob([out], { type: "application/pdf" });
}
