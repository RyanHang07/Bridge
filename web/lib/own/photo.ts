// A photo, made ready to send: redrawn at 2,000 px or less as a JPEG. Redrawing also drops the hidden data
// phones add (place, time, device).

import type { Photo } from "./providers";

const MAX_SIDE = 2000;

export async function preparePhoto(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  // A see-through PNG would turn black as a JPEG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { mime: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.9).split(",")[1] };
}
