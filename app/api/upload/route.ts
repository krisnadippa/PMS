import crypto from "crypto";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { dataUrl, folder = "familienhaus" } = (await req.json()) as {
      dataUrl: string;
      folder?: string;
    };

    if (!dataUrl) {
      return NextResponse.json({ error: "Data gambar kosong." }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    // Fallback: if Cloudinary is not configured yet, return the compressed dataUrl
    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({ url: dataUrl, provider: "inline-compressed" });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("file", dataUrl);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: "POST",
      body: formData,
    });

    const json = await res.json();
    if (!res.ok || !json.secure_url) {
      return NextResponse.json(
        { error: json.error?.message || "Gagal upload ke Cloudinary." },
        { status: 500 }
      );
    }

    const isImage = json.resource_type === "image" && json.format !== "pdf";
    const finalUrl = isImage
      ? String(json.secure_url).replace("/upload/", "/upload/f_auto,q_auto/")
      : String(json.secure_url);

    return NextResponse.json({ url: finalUrl, provider: "cloudinary" });
  } catch {
    return NextResponse.json({ error: "Gagal memproses upload gambar." }, { status: 500 });
  }
}
