export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { UserAccount } from "@/lib/types";

function omitPassword(user: UserAccount): Omit<UserAccount, "password"> {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ users: db.users.map(omitPassword) });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { email, password } = body as { email?: string; password?: string };

  const db = await readDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === (email || "").trim().toLowerCase() && u.password === password
  );

  if (!user) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }
  if (user.status !== "Active") {
    return NextResponse.json(
      { error: "Akun Anda masih menunggu persetujuan Super Admin." },
      { status: 403 }
    );
  }

  return NextResponse.json({ user: omitPassword(user) });
}

// Request Member baru ke Super Admin
export async function PUT(req: Request) {
  const body = await req.json();
  const { name, email, password, role } = body as {
    name?: string;
    email?: string;
    password?: string;
    role?: "Admin" | "PIC";
  };

  if (!name?.trim() || !email?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "Nama, email, dan password wajib diisi." }, { status: 400 });
  }

  const db = await readDb();
  if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: email.trim(),
    password: password.trim(),
    role: role || "PIC",
    status: "Pending" as const,
  };

  db.users.push(newUser);
  await writeDb(db);

  return NextResponse.json({ user: omitPassword(newUser) }, { status: 201 });
}

// Approve / Toggle status member oleh Super Admin
export async function PATCH(req: Request) {
  const body = await req.json();
  const { id, status } = body as { id: string; status: "Active" | "Pending" };

  const db = await readDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
  }

  db.users[idx].status = status;
  await writeDb(db);
  return NextResponse.json({ user: omitPassword(db.users[idx]) });
}
