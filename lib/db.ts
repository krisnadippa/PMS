import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { LocalDatabase } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

const globalForDb = globalThis as unknown as {
  __familienPgPool?: Pool;
  __familienTableReady?: boolean;
  __familienDbCache?: LocalDatabase;
  __familienCacheStamp?: string;
};

function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL belum diatur di .env.local");
  }
  if (!globalForDb.__familienPgPool) {
    const cleanUrl = url.replace(/sslmode=require\b/i, "sslmode=verify-full");
    globalForDb.__familienPgPool = new Pool({
      connectionString: cleanUrl,
      ssl: { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalForDb.__familienPgPool;
}

const INITIAL_DB: LocalDatabase = {
  users: [
    {
      id: "usr-1",
      name: "Angga Pratama",
      email: "angga@familienhaus.id",
      password: "admin123",
      role: "Super Admin",
      status: "Active",
    },
  ],
  properties: [
    { code: "PRS", name: "PRS - Parung Serab Residence" },
    { code: "TCS", name: "TCS - The Crest Suite" },
    { code: "KNG", name: "KNG - Kuningan Living" },
  ],
  units: [
    { id: "u-1", propertyCode: "PRS", unitNumber: "1/C05/01", type: "Studio", status: "Available", ownerName: "Bpk. Hendra Wijaya" },
    { id: "u-2", propertyCode: "PRS", unitNumber: "2/B05/11", type: "1 BR", status: "Available", ownerName: "Ibu Ratna Sari" },
    { id: "u-3", propertyCode: "PRS", unitNumber: "3/B08/05", type: "2 BR", status: "Active", ownerName: "Bpk. Hendra Wijaya" },
    { id: "u-4", propertyCode: "PRS", unitNumber: "1/A02/03", type: "Studio", status: "Active", ownerName: "Ibu Melissa" },
    { id: "u-5", propertyCode: "TCS", unitNumber: "2/C19/08", type: "1 BR", status: "Available", ownerName: "Bpk. Daniel" },
    { id: "u-6", propertyCode: "TCS", unitNumber: "3/A22/05", type: "2 BR", status: "Booking", ownerName: "Bpk. Daniel" },
    { id: "u-7", propertyCode: "KNG", unitNumber: "1/C03/02", type: "Studio", status: "Available", ownerName: "Ibu Ratna Sari" },
    { id: "u-8", propertyCode: "KNG", unitNumber: "2/D10/04", type: "1 BR", status: "Standardisasi", ownerName: "Ibu Melissa" },
  ],
  pics: [
    { code: "MAP", name: "MAP - Muhammad Arif Pratama" },
    { code: "SAM", name: "SAM - Samuel Wijaya" },
    { code: "BDW", name: "BDW - Budi Darmawan" },
    { code: "KDP", name: "KDP - Karina Dwi Putri" },
  ],
  showUnits: [],
  admissions: [],
  logistics: [
    { id: "log-1", sku: "MAT-AC-01", name: "Freon R32 + Jasa Isi", category: "AC", stock: 12, minStock: 4, unit: "tabung", unitPrice: 185000 },
    { id: "log-2", sku: "MAT-PL-01", name: "Kran Wastafel Stainless", category: "Plumbing", stock: 8, minStock: 3, unit: "pcs", unitPrice: 145000 },
    { id: "log-3", sku: "MAT-EL-01", name: "Lampu LED Downlight 12W", category: "Listrik", stock: 24, minStock: 6, unit: "pcs", unitPrice: 45000 },
    { id: "log-4", sku: "MAT-PL-02", name: "Selang Flexible Shower", category: "Plumbing", stock: 5, minStock: 3, unit: "pcs", unitPrice: 95000 },
    { id: "log-5", sku: "MAT-FN-01", name: "Engsel Pintu Lemari Slowmotion", category: "Furniture", stock: 16, minStock: 5, unit: "pcs", unitPrice: 35000 },
  ],
  maintenanceTickets: [],
  additionalRequests: [],
  receivables: [],
  settlements: [],
  depositAdjustments: [],
  ownerSurveys: [],
  ownerAdmissions: [],
  invoices: [],
  vendors: [
    {
      id: "vnd-1",
      supplierName: "REDJO MULYO FURNITURE",
      contactPerson: "AAN SUSANTO",
      phone: "0812-8800-1122",
      email: "",
      address: "Sawangan, Depok",
      notes: "Furniture & custom lemari",
    },
    {
      id: "vnd-2",
      supplierName: "WADUNG CONSTRUCTION",
      contactPerson: "CASWAD",
      phone: "0813-9900-3344",
      email: "",
      address: "Krukut Gandul",
      notes: "Sipil, nat KM, waterproofing",
    },
    {
      id: "vnd-3",
      supplierName: "TB. PERSADA",
      contactPerson: "MARTIN",
      phone: "0811-2233-4455",
      email: "",
      address: "Pengadegan Timur",
      notes: "Material bangunan & plumbing",
    },
  ],
  stockPurchases: [],
  vendorPayments: [],
  parkingMembers: [],
  dailyTasks: [],
};

async function initAndLoadFromNeon(): Promise<LocalDatabase> {
  const pool = getPool();
  if (!globalForDb.__familienTableReady) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    globalForDb.__familienTableReady = true;
  }

  if (globalForDb.__familienDbCache && globalForDb.__familienCacheStamp) {
    try {
      const { rows: stampRows } = await pool.query(
        `SELECT updated_at::text AS stamp FROM app_state WHERE id = 'main' LIMIT 1`
      );
      if (stampRows[0]?.stamp && stampRows[0].stamp === globalForDb.__familienCacheStamp) {
        return structuredClone(globalForDb.__familienDbCache);
      }
    } catch {
      // Fallback to full load below
    }
  }

  const { rows } = await pool.query(
    `SELECT data, updated_at::text AS stamp FROM app_state WHERE id = 'main' LIMIT 1`
  );
  let parsed: Partial<LocalDatabase>;
  let stamp = "";

  if (rows.length === 0) {
    let seed: LocalDatabase = INITIAL_DB;
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, "utf-8");
        const fileParsed = JSON.parse(raw) as Partial<LocalDatabase>;
        seed = { ...INITIAL_DB, ...fileParsed };
      } catch {
        seed = INITIAL_DB;
      }
    }
    const { rows: inserted } = await pool.query(
      `INSERT INTO app_state (id, data, updated_at) VALUES ('main', $1::jsonb, clock_timestamp()) ON CONFLICT (id) DO NOTHING RETURNING updated_at::text AS stamp`,
      [JSON.stringify(seed)]
    );
    parsed = seed;
    stamp = inserted[0]?.stamp || "";
  } else {
    parsed = (rows[0]?.data || {}) as Partial<LocalDatabase>;
    stamp = rows[0]?.stamp || "";
  }

  const hydrated: LocalDatabase = {
    ...INITIAL_DB,
    ...parsed,
    logistics: parsed.logistics ?? INITIAL_DB.logistics,
    maintenanceTickets: parsed.maintenanceTickets ?? INITIAL_DB.maintenanceTickets,
    additionalRequests: parsed.additionalRequests ?? INITIAL_DB.additionalRequests,
    receivables: parsed.receivables ?? INITIAL_DB.receivables,
    settlements: parsed.settlements ?? INITIAL_DB.settlements,
    depositAdjustments: parsed.depositAdjustments ?? INITIAL_DB.depositAdjustments,
    ownerSurveys: parsed.ownerSurveys ?? INITIAL_DB.ownerSurveys,
    ownerAdmissions: parsed.ownerAdmissions ?? INITIAL_DB.ownerAdmissions,
    invoices: parsed.invoices ?? INITIAL_DB.invoices,
    vendors: parsed.vendors ?? INITIAL_DB.vendors,
    stockPurchases: parsed.stockPurchases ?? INITIAL_DB.stockPurchases,
    vendorPayments: parsed.vendorPayments ?? INITIAL_DB.vendorPayments,
    parkingMembers: parsed.parkingMembers ?? INITIAL_DB.parkingMembers,
    dailyTasks: parsed.dailyTasks ?? INITIAL_DB.dailyTasks,
  };

  if (stamp) {
    globalForDb.__familienDbCache = structuredClone(hydrated);
    globalForDb.__familienCacheStamp = stamp;
  }

  return hydrated;
}

export async function readDb(): Promise<LocalDatabase> {
  return initAndLoadFromNeon();
}

export async function writeDb(data: LocalDatabase): Promise<void> {
  const pool = getPool();
  const { rows } = await pool.query(
    `INSERT INTO app_state (id, data, updated_at) VALUES ('main', $1::jsonb, clock_timestamp()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = clock_timestamp() RETURNING updated_at::text AS stamp`,
    [JSON.stringify(data)]
  );
  if (rows[0]?.stamp) {
    globalForDb.__familienDbCache = structuredClone(data);
    globalForDb.__familienCacheStamp = rows[0].stamp;
  }
}
