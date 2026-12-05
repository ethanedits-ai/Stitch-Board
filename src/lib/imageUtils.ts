import { StoredImage } from "../types";

export const DEFAULT_SIGNATURE = "By: Ethan's Edits";

export function formatPostNumber(postNo: number): string {
  return String(postNo).padStart(4, "0");
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function formatBoardTimestamp(timestamp: number): string {
  const d = new Date(timestamp);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  const day = DAYS[d.getDay()];
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${mm}/${dd}/${yy}(${day})${hh}:${min}:${ss}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file."));
    img.src = src;
  });
}

export interface CompressedImageResult {
  image: StoredImage;
  originalBytes: number;
}

export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("HTML5 Canvas 2D context is unavailable.");
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Canvas image compression failed."));
        },
        "image/jpeg",
        quality
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "build_photo";
    const safeName = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) + ".jpg";

    return {
      originalBytes: file.size,
      image: {
        blob,
        filename: safeName,
        width: targetWidth,
        height: targetHeight,
        sizeBytes: blob.size,
      },
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function blobToBase64(blob: Blob): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to read image data."));
        return;
      }
      const [header, base64] = result.split(",");
      const mimeMatch = header?.match(/data:(.*?);/);
      resolve({
        base64: base64 || "",
        mimeType: mimeMatch?.[1] || blob.type || "image/jpeg",
      });
    };
    reader.onerror = () => reject(new Error("Failed to convert photo to base64."));
    reader.readAsDataURL(blob);
  });
}

export async function storedImageToBase64(
  image: StoredImage
): Promise<{ base64: string; mimeType: string }> {
  if (image.blob) {
    return blobToBase64(image.blob);
  }
  if (image.staticUrl) {
    const response = await fetch(image.staticUrl);
    if (!response.ok) {
      throw new Error("Could not load starter build photo for AI analysis.");
    }
    const blob = await response.blob();
    return blobToBase64(blob);
  }
  throw new Error("No image data found on this post.");
}
