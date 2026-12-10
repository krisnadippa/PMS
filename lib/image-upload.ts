export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressAndUploadImage(
  file: File,
  folder = "familienhaus"
): Promise<string> {
  const compressedDataUrl = await compressImageFile(file, 1200, 0.75);
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl: compressedDataUrl, folder }),
  });
  const json = await res.json();
  if (!res.ok || !json.url) {
    throw new Error(json.error || "Gagal upload gambar.");
  }
  return json.url as string;
}

export async function uploadAnyFile(
  file: File,
  folder = "familienhaus"
): Promise<string> {
  if (file.type.startsWith("image/")) {
    return compressAndUploadImage(file, folder);
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl, folder }),
  });
  const json = await res.json();
  if (!res.ok || !json.url) {
    throw new Error(json.error || "Gagal upload file.");
  }
  return json.url as string;
}
