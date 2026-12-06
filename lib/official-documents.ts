export interface OfficialDocData {
  contractNumber: string;
  nama: string;
  idType: string;
  noId: string;
  alamat: string;
  namaApartemen: string;
  nomorProperty: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  masaSewa: string;
  periodePembayaran: string;
  hargaSewa: string;
  depositSewa: string;
  tanggalDeposit: string;
  depositSewaTermin2: string;
  tanggalDepositTermin2: string;
  tanggalCheckIn: string;
}

const BASE_STYLES = `
  @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; line-height: 1.42; color: #111; margin: 0; padding: 0; }
  .header { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
  .header img { width: 68px; height: 68px; object-fit: contain; border-radius: 50%; }
  .title-wrap { flex: 1; text-align: center; padding-right: 68px; }
  .title { font-size: 13pt; font-weight: bold; text-decoration: underline; margin: 0; }
  .subtitle { font-size: 10.5pt; margin: 3px 0 0 0; }
  .kv-table { width: 100%; border-collapse: collapse; margin: 6px 0 10px 0; }
  .kv-table td { padding: 2px 4px; vertical-align: top; }
  .kv-label { width: 155px; }
  .kv-colon { width: 14px; }
  .clause-table { width: 100%; border-collapse: collapse; margin: 8px 0 14px 0; }
  .clause-table td { border: 1px solid #222; padding: 6px 8px; vertical-align: top; font-size: 9.8pt; }
  .clause-no { width: 28px; text-align: center; font-weight: bold; }
  .footer { margin-top: 18px; border-left: 4px solid #F5B014; padding-left: 10px; font-size: 8.5pt; color: #333; line-height: 1.35; }
  .sig-grid { display: flex; justify-content: space-between; margin-top: 26px; text-align: center; }
  .sig-box { width: 42%; }
  .sig-space { height: 58px; }
  .sig-center { text-align: center; margin-top: 22px; }
  .page-break { page-break-before: always; }
  @media print {
    .no-print { display: none !important; }
  }
  .print-bar { background: #3F3F3F; color: #fff; padding: 10px 18px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
  .print-btn { background: #F5B014; color: #111; border: none; padding: 7px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; }
`;

function openPrintWindow(html: string, title: string) {
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) return;
  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${BASE_STYLES}</style></head><body>
    <div class="print-bar no-print">
      <span>Preview Dokumen Resmi — <strong>${title}</strong></span>
      <button class="print-btn" onclick="window.print()">Cetak / Simpan PDF</button>
    </div>
    <div style="padding: 18px 24px;">${html}</div>
  </body></html>`);
  win.document.close();
}

export function openOfficialContractPrint(d: OfficialDocData) {
  const nomor = `SPS-${d.contractNumber || "....../....-....-01/....26"}`;
  const footer = `<div class="footer"><strong>Office :</strong><br/>Apartemen Pancoran Riverside<br/>Jl. Pengadegan Timur I /30<br/>WA : 0899 3993 202</div>`;
  const header = (t: string, sub?: string) => `
    <div class="header">
      <img src="/logo-familien.jpg" alt="Familien Haus Living" />
      <div class="title-wrap">
        <p class="title">${t}</p>
        ${sub ? `<p class="subtitle">${sub}</p>` : ""}
      </div>
    </div>`;

  const html = `
    ${header("SURAT PERJANJIAN SEWA", `Nomor : ${nomor}`)}
    <p>Perjanjian sewa ini dibuat pada tanggal <strong>${d.tanggalMulai || ".........."}</strong> antara:</p>
    <table class="kv-table">
      <tr><td class="kv-label">1. Nama</td><td class="kv-colon">:</td><td>PT FAMILIEN KREATIF VENTURA (c.q. Pemilik Properti)</td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;Alamat</td><td class="kv-colon">:</td><td>Apartemen Pancoran Riverside, Jl. Pengadegan Timur I/30</td></tr>
    </table>
    <p>Yang selanjutnya disebut sebagai <strong>PIHAK PERTAMA, Pemilik</strong></p>
    <table class="kv-table">
      <tr><td class="kv-label">2. Nama</td><td class="kv-colon">:</td><td><strong>${d.nama || "-"}</strong></td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;${d.idType || "NIK"}</td><td class="kv-colon">:</td><td>${d.noId || "-"}</td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;Alamat</td><td class="kv-colon">:</td><td>${d.alamat || "-"}</td></tr>
    </table>
    <p>Yang bertindak sebagai <strong>PIHAK KEDUA, Penyewa</strong></p>
    <p>Pihak Pertama dan Pihak Kedua secara bersama-sama dalam Perjanjian ini disebut sebagai "Para Pihak".</p>
    <p><strong>Para Pihak menerangkan sebagai berikut:</strong><br/>
    Bahwa dengan menggunakan layanan jasa PT FAMILIEN KREATIF VENTURA (selanjutnya dalam Perjanjian ini disebut <strong>"Familien Haus"</strong>) sebagai penyedia properti dan sarana pembayaran atas sewa-menyewa tersebut, Pihak Pertama dengan ini menyatakan setuju untuk menyewakan kepada Pihak Kedua, dan Pihak Kedua menyatakan setuju untuk menyewa dari Pihak Pertama, sebuah unit properti dengan rincian sebagai berikut:</p>

    <p><strong>1. OBJEK SEWA</strong></p>
    <table class="kv-table">
      <tr><td class="kv-label">Nama Apartemen</td><td class="kv-colon">:</td><td>${d.namaApartemen}</td></tr>
      <tr><td class="kv-label">Tower/ Lantai / No</td><td class="kv-colon">:</td><td>${d.nomorProperty || "-"}</td></tr>
      <tr><td class="kv-label">Kondisi</td><td class="kv-colon">:</td><td>Baik &amp; Siap Huni</td></tr>
    </table>

    <p><strong>2. JANGKA WAKTU DAN HARGA SEWA</strong></p>
    <table class="kv-table">
      <tr><td class="kv-label">Periode sewa</td><td class="kv-colon">:</td><td>${d.tanggalMulai || "-"} s/d ${d.tanggalSelesai || "-"}</td></tr>
      <tr><td class="kv-label">Masa sewa</td><td class="kv-colon">:</td><td>${d.masaSewa || "-"} Bulan</td></tr>
      <tr><td class="kv-label">Harga sewa</td><td class="kv-colon">:</td><td><strong>Rp ${d.hargaSewa || "-"}</strong></td></tr>
      <tr><td class="kv-label">Sistem Pembayaran</td><td class="kv-colon">:</td><td>Per ${d.periodePembayaran || "1"} Bulan</td></tr>
      <tr><td class="kv-label">Deposit sewa</td><td class="kv-colon">:</td><td>- Termin 1 : Rp ${d.depositSewa || "-"} (Dibayarkan ${d.tanggalDeposit || "-"})<br/>- Termin 2 : Rp ${d.depositSewaTermin2 || "-"} (Dibayarkan ${d.tanggalDepositTermin2 || "-"})</td></tr>
    </table>
    <p>- Deposit hangus jika <strong>Penyewa</strong> mengakhiri kontrak sebelum masa sewa berakhir.<br/>
    - Jika Deposit Sewa belum <strong>dibayarkan</strong> sesuai tanggal yang ditentukan, Listrik dan Air di unit akan dimatikan sampai pembayaran diterima. (Biaya Aktivasi Listrik Air Rp 150.000)</p>
    ${footer}

    <div class="page-break"></div>
    ${header("3. HAK DAN KEWAJIBAN PARA PIHAK")}
    <p><strong>PENYEWA / PIHAK KEDUA</strong></p>
    <table class="clause-table">
      <tr><td class="clause-no">1.</td><td><strong>Pihak Kedua</strong> wajib melakukan pembayaran sewa tepat waktu sesuai dengan tanggal jatuh tempo berdasarkan periode sewa. Pembayaran dilakukan melalui transfer ke rekening Bank Mandiri a.n. <strong>PT FAMILIEN KREATIF VENTURA</strong> nomor <strong>1250032661985</strong>. Familien Haus akan mengirimkan pemberitahuan 7 (tujuh) hari sebelum tanggal jatuh tempo.</td></tr>
      <tr><td class="clause-no">2.</td><td><strong>Pihak Kedua</strong> wajib melakukan pembayaran Deposit Sewa sebagai jaminan. Pengembalian Deposit Sewa dalam waktu 14 hari Kerja setelah kunci dan akses diterima kembali, dikurangi biaya-biaya kewajiban (Listrik &amp; Air, Cut Off Rp 35.000, Pemeliharaan AC Rp 30.000/Bln, Nat KM Rp 25.000/Bln maks Rp 275.000, Aktivasi WE Rp 150.000, Denda Rp 10.000/Hari min. Rp 100.000, Kebersihan Rp 85.000/Jam min. Rp 170.000).</td></tr>
      <tr><td class="clause-no">3.</td><td><strong>Pihak Kedua</strong> wajib memelihara dan merawat unit properti, termasuk kewajiban Pencucian AC berkala setiap 3 bulan sekali (Rp 90.000/unit AC).</td></tr>
      <tr><td class="clause-no">4.</td><td><strong>Pihak Kedua</strong> berhak mendapatkan masa garansi perbaikan kerusakan fasilitas selama 7x24 Jam setelah kunci unit diterima.</td></tr>
      <tr><td class="clause-no">5.</td><td><strong>Pihak Kedua</strong> wajib memberikan konfirmasi secara tertulis melalui WhatsApp paling lambat 14 (empat belas) hari sebelum masa sewa berakhir mengenai perpanjangan atau pengakhiran masa sewa.</td></tr>
      <tr><td class="clause-no">6.</td><td><strong>Pihak Kedua</strong> dilarang mengalihkan, menyewakan kembali, atau menggunakan unit untuk kepentingan komersial tanpa persetujuan tertulis dari Pihak Pertama/Familien Haus.</td></tr>
    </table>
    <p><strong>PEMILIK / PIHAK PERTAMA</strong></p>
    <table class="clause-table">
      <tr><td class="clause-no">1.</td><td><strong>Pihak Pertama</strong> (diwakili Familien Haus) berkewajiban memberikan pelayanan sesuai standar dan membantu penyelesaian kendala teknis unit.</td></tr>
      <tr><td class="clause-no">2.</td><td><strong>Pihak Pertama</strong> berhak mengenakan denda keterlambatan sewa pada H+1 (min. Rp100.000,-) dan pemutusan sementara aliran listrik dan air (aktivasi kembali Rp150.000,-).</td></tr>
    </table>

    <p style="text-align:right; margin-top:22px;">Jakarta, ${d.tanggalCheckIn || "............"}</p>
    <div class="sig-grid">
      <div class="sig-box">
        <div>PIHAK PERTAMA</div>
        <div class="sig-space"></div>
        <div><strong>Pemilik Properti</strong></div>
      </div>
      <div class="sig-box">
        <div>PIHAK KEDUA</div>
        <div class="sig-space"></div>
        <div><strong>${d.nama || "Penyewa"}</strong></div>
      </div>
    </div>
    <div class="sig-center">
      <div class="sig-space"></div>
      <div><strong>Manager Operasional</strong><br/><strong>Familien Kreatif Ventura</strong></div>
    </div>
    ${footer}
  `;

  openPrintWindow(html, `Surat Perjanjian Sewa - ${d.nama || "Tenant"}`);
}

export function openOfficialOccupancyPrint(d: OfficialDocData) {
  const nomor = `SLH-${d.contractNumber || "....../....-....-01/....26/LAMP1"}`;
  const html = `
    <div class="header">
      <img src="/logo-familien.jpg" alt="Familien Haus Living" />
      <div class="title-wrap">
        <p class="title">SURAT LAPOR HUNI APARTEMEN</p>
        <p class="subtitle">Nomor : ${nomor}</p>
      </div>
    </div>
    <p>Surat Lapor Huni ini dibuat pada tanggal <strong>${d.tanggalCheckIn || ".........."}</strong> antara:</p>
    <table class="kv-table">
      <tr><td class="kv-label">1. Nama</td><td class="kv-colon">:</td><td>PT FAMILIEN KREATIF VENTURA (c.q. Pemilik Properti)</td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;Alamat</td><td class="kv-colon">:</td><td>Apartemen Pancoran Riverside, Jl. Pengadegan Timur I/30</td></tr>
    </table>
    <p>Yang selanjutnya disebut sebagai <strong>PIHAK PERTAMA, Pemilik</strong></p>
    <table class="kv-table">
      <tr><td class="kv-label">2. Nama</td><td class="kv-colon">:</td><td><strong>${d.nama || "-"}</strong></td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;${d.idType || "NIK"}</td><td class="kv-colon">:</td><td>${d.noId || "-"}</td></tr>
      <tr><td class="kv-label">&nbsp;&nbsp;&nbsp;Alamat</td><td class="kv-colon">:</td><td>${d.alamat || "-"}</td></tr>
    </table>
    <p>Yang selanjutnya disebut sebagai <strong>PIHAK KEDUA, Penyewa</strong></p>
    <p>Adapun objek sewa yang ditransaksikan antara Kedua Belah Pihak adalah:</p>
    <table class="kv-table">
      <tr><td class="kv-label">Nama Apartemen</td><td class="kv-colon">:</td><td>${d.namaApartemen}</td></tr>
      <tr><td class="kv-label">Tower / Lantai / No</td><td class="kv-colon">:</td><td>${d.nomorProperty || "-"}</td></tr>
      <tr><td class="kv-label">Kondisi</td><td class="kv-colon">:</td><td>Baik &amp; Siap Huni</td></tr>
      <tr><td class="kv-label">Periode sewa</td><td class="kv-colon">:</td><td>${d.tanggalMulai || "-"} s/d ${d.tanggalSelesai || "-"}</td></tr>
      <tr><td class="kv-label">Masa sewa</td><td class="kv-colon">:</td><td>${d.masaSewa || "-"} Bulan</td></tr>
    </table>
    <p>Demikian surat ini dibuat untuk keperluan pembuatan <strong>Surat Lapor Huni</strong> yang ditujukan sebagai arsip kantor pengelola, supaya dapat digunakan sebagaimana mestinya.</p>
    <div class="sig-grid">
      <div class="sig-box">
        <div>PIHAK PERTAMA</div>
        <div class="sig-space"></div>
        <div><strong>Pemilik Properti</strong></div>
      </div>
      <div class="sig-box">
        <div>PIHAK KEDUA</div>
        <div class="sig-space"></div>
        <div><strong>${d.nama || "Penyewa"}</strong></div>
      </div>
    </div>
    <div class="sig-center">
      <div>Mengetahui,</div>
      <div class="sig-space"></div>
      <div>Manager Operasional<br/><strong>Familien Kreatif Ventura</strong></div>
    </div>
    <div class="footer"><strong>Office :</strong><br/>Apartemen Pancoran Riverside<br/>Jl. Pengadegan Timur I /30<br/>WA : 0899 3993 202</div>
  `;

  openPrintWindow(html, `Surat Lapor Huni - ${d.nama || "Tenant"}`);
}
