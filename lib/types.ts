export type UnitStatus = "Available" | "Active" | "Booking" | "Standardisasi";

export interface PropertyMaster {
  code: string;
  name: string;
  ownerName?: string;
  alamat?: string;
  noRekening?: string;
}

export interface UnitMaster {
  id: string;
  propertyCode: string;
  unitNumber: string; // e.g. "1/C05/01", "2/B05/11", "3/B08/05"
  type: "Studio" | "1 BR" | "2 BR";
  status: UnitStatus;
  kondisi?: "Furnished" | "Unfurnished" | "Semi Furnished";
  luas?: string;
  ipl?: number;
  ownerName?: string;
  ownerContact?: string;
  ownerEmail?: string;
  ownerRekening?: string;
  namaPemilikRekening?: string;
  ownerKerjasamaMulai?: string;
  ownerKerjasamaSelesai?: string;
}

export interface PicMaster {
  code: string;
  name: string;
}

export type ShowUnitStatus = "Pending" | "Done" | "Cancelled";

export interface DoneUnitEntry {
  unitId: string;
  unitNumber: string;
  photos: (string | null)[]; // up to 4 data/file URLs
}

export interface ShowUnitRequest {
  id: string;
  nama: string;
  noWhatsapp: string;
  tanggalShowUnit: string; // YYYY-MM-DD
  jamShowUnit: string; // HH:mm
  rencanaCheckIn?: string; // YYYY-MM-DD
  referral?: string;
  namaReferral?: string;
  kodeProperty: string;
  kodePic: string;
  typeUnitDiminati?: string;
  rangeBudget?: string;
  catatanAwal?: string;
  status: ShowUnitStatus;
  doneUnits?: DoneUnitEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface TenantAdmission {
  id: string;
  nama: string;
  noWhatsapp: string;
  email?: string;
  idType: "KTP" | "Passport";
  noId: string;
  alamat: string;
  rekeningPenghuni?: string;
  kontakDarurat?: string;
  tanggalShowUnit?: string;
  tanggalCheckIn: string;
  referral?: string;
  namaReferral?: string;
  kodePic?: string;
  kodeProperty: string;
  nomorProperty: string;
  tanggalMulaiKontrak: string;
  tanggalSelesaiKontrak: string;
  masaSewa: string;
  periodePembayaran: string;
  iplOption?: "Dibayar Tenant" | "Free IPL";
  hargaSewa: string;
  depositSewa: string;
  tanggalDeposit: string;
  depositSewaTermin2: string;
  tanggalDepositTermin2: string;
  ktpPhoto?: string | null;
  handoverPhotos: (string | null)[];
  contractNumber: string;
  signedContractFile?: string | null;
  signedContractName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "Super Admin" | "Admin" | "PIC";
  status: "Active" | "Pending";
}

// --- NEW INTERCONNECTED MODULES ---

export interface LogisticsItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  unit: string;
  unitPrice: number;
}

export interface MaintenanceMaterialUsage {
  itemId: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export type ChargeTarget = "Owner" | "Tenant" | "Internal FHL";
export type TicketStatus = "Open" | "In Progress" | "Done";

export interface MaintenanceTicket {
  id: string;
  ticketNo: string;
  tanggal: string;
  kodeProperty: string;
  nomorUnit: string;
  pelapor: string;
  kategori: "AC" | "Plumbing" | "Listrik" | "Furniture" | "Lainnya";
  deskripsi: string;
  picTeknisi: string;
  materials: MaintenanceMaterialUsage[];
  biayaJasa: number;
  totalBiaya: number;
  chargeTo: ChargeTarget;
  status: TicketStatus;
  postedToFinance: boolean;
  settledInTransferId?: string | null;
  tahap1Done?: boolean;
  tahap1Photos?: string[];
  tahap2Photos?: (string | null)[];
  createdAt: string;
  // Extended fields matching Pages 12-13 (Work Order)
  jamMulai?: string;
  jamSelesai?: string;
  kodeKerja?: "Teknis" | "Log";
  kodeVendor?: "Int" | "Ext";
  qty?: number;
  satuan?: string;
  hargaSatuan?: number;
  biayaAdmin?: number;
  statusKerja?: "On Track" | "Done" | "Pending" | "Cancelled";
  statusBayar?: "Unpaid" | "Paid";
  kodePembayaran?: string;
  catatanPekerjaan?: string;
  photos?: (string | null)[];
}

export interface InvoiceRecord {
  id: string;
  tanggalInvoice: string;
  kodeProperty: string;
  nomorProperty: string;
  typeInvoice: "CSI" | "CSO";
  nomorInvoice: string;
  status: "Open" | "Paid";
  jatuhTempo: string;
  jumlahTagihan: number;
  sisaTagihan: number;
  // Cash In / Cash Out breakdown (Page 15)
  downPayment?: number;
  tglDownPayment?: string;
  fullPayment?: number;
  tglFullPayment?: string;
  depositTerm1?: number;
  tglDepositTerm1?: string;
  depositTerm2?: number;
  tglDepositTerm2?: string;
  biayaSewa?: number;
  jumlahPeriode?: number;
  fakturBerulang?: boolean;
  reqBiaya?: string;
  qtyOut?: number;
  hargaSatuanOut?: number;
}

export interface AdditionalRequest {
  id: string;
  tanggal: string;
  kodeProperty: string;
  nomorUnit: string;
  namaPemohon: string;
  jenisRequest: string;
  keterangan: string;
  biaya: number;
  chargeTo: ChargeTarget;
  status: "Pending" | "Approved" | "Done";
  postedToFinance: boolean;
  createdAt: string;
}

export interface FinanceReceivable {
  id: string;
  tanggal: string;
  sumber: "Maintenance & Logistic" | "Additional & Request" | "Sewa Tenant";
  refId: string;
  kodeProperty: string;
  nomorUnit: string;
  pihakTertagih: string;
  chargeTo: ChargeTarget;
  deskripsi: string;
  nominal: number;
  status: "Unpaid (Piutang)" | "Deducted in Settlement" | "Paid";
  settlementId?: string | null;
}

export interface OwnerSettlement {
  id: string;
  tanggalTransfer: string;
  periode: string;
  ownerName: string;
  kodeProperty: string;
  nomorUnit: string;
  bankInfo: string;
  pendapatanBruto: number;
  managementFee: number;
  potonganMaintenance: number;
  potonganAdditional: number;
  netTransfer: number;
  deductedReceivableIds: string[];
  status: "Transferred";
  buktiTransfer?: string;
  catatanTransfer?: string;
}

export interface DepositAdjustment {
  admissionId: string;
  potonganKerusakan: number;
  catatanPotongan: string;
  statusRefund: "Held" | "On Progress" | "Done" | "No RFD" | "Refunded";
  tanggalRefund?: string;
  bankAccount?: string;
  nameAccount?: string;
  checkOutDate?: string;
}

export interface OwnerSurvey {
  id: string;
  namaOwner: string;
  noWhatsapp: string;
  kodeProperty: string;
  nomorUnit: string;
  tanggalSurvey: string;
  jamSurvey: string;
  picSurvey: string;
  catatanStandardisasi: string;
  status: "Pending" | "Done" | "Cancelled";
  photos?: (string | null)[];
}

export interface OwnerAdmission {
  id: string;
  namaOwner: string;
  noWhatsapp: string;
  email?: string;
  noKtp: string;
  bankName: string;
  noRekening: string;
  namaPemilikRekening?: string;
  kodeProperty: string;
  nomorUnit: string;
  typeUnit: "Studio" | "1 BR" | "2 BR";
  kondisi?: "Furnished" | "Unfurnished" | "Semi Furnished";
  luas?: string;
  ipl?: number;
  jenisKerjasama?: string;
  managementFeePct: number;
  tanggalMulai: string;
  tanggalSelesai?: string;
  ktpPhoto?: string | null;
  pksFile?: string | null;
  pksFileName?: string;
  unitPhotos?: (string | null)[];
  createdAt: string;
}

export interface VendorSupplier {
  id: string;
  supplierName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

export interface StockPurchase {
  id: string;
  tanggal: string;
  supplierId: string;
  supplierName: string;
  itemId: string;
  itemName: string;
  qty: number;
  hargaBeliSatuan: number;
  total: number;
}

export interface VendorPayment {
  id: string;
  namaVendor: string;
  pic: string;
  tanggal: string;
  nomorUnit: string;
  jenisPerbaikan: string;
  qty: number;
  satuan: string;
  hargaSatuan: number;
  total: number;
  status: "Unpaid" | "Paid";
}

export interface ParkingMember {
  id: string;
  noUnit: string;
  plat: string;
  jenisKendaraan: "MOTOR" | "CAR";
  status: "Familien Haus Living" | "Check Out";
  nama: string;
  email: string;
  bayarVia: "QRIS" | "Transfer";
  jumlah: number;
  trfGradeo: number;
}

export interface DailyTask {
  id: string;
  tanggal: string;
  hari: string;
  divisi: string;
  pic: string;
  unitProject: string;
  pekerjaan: string;
  deskripsi: string;
  jam: string;
  status: "On Progress" | "Done" | "Pending";
  linkUpdate: string;
}

export interface LocalDatabase {
  users: UserAccount[];
  properties: PropertyMaster[];
  units: UnitMaster[];
  pics: PicMaster[];
  showUnits: ShowUnitRequest[];
  admissions: TenantAdmission[];
  logistics: LogisticsItem[];
  maintenanceTickets: MaintenanceTicket[];
  additionalRequests: AdditionalRequest[];
  receivables: FinanceReceivable[];
  settlements: OwnerSettlement[];
  depositAdjustments: DepositAdjustment[];
  ownerSurveys: OwnerSurvey[];
  ownerAdmissions: OwnerAdmission[];
  invoices: InvoiceRecord[];
  vendors: VendorSupplier[];
  stockPurchases: StockPurchase[];
  vendorPayments: VendorPayment[];
  parkingMembers: ParkingMember[];
  dailyTasks: DailyTask[];
}
