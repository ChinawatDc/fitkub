export type VisionMediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";

export type PreparedVisionImage = {
  bytes: Buffer;
  contentType: VisionMediaType;
};

const MAX_EDGE = 1280;
const TARGET_BYTES = 1024 * 1024;
const FALLBACK_MAX_BYTES = 4 * 1024 * 1024;

function fallbackContentType(contentType?: string): VisionMediaType {
  if (contentType === "image/png") return "image/png";
  if (contentType === "image/webp") return "image/webp";
  if (contentType === "image/gif") return "image/gif";
  return "image/jpeg";
}

export async function prepareImageForVision(
  bytes: Buffer,
  contentType?: string,
): Promise<PreparedVisionImage> {
  try {
    const sharp = (await import("sharp")).default;
    let quality = 80;
    let out = await sharp(bytes, { animated: false, pages: 1 })
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    while (out.byteLength > TARGET_BYTES && quality > 40) {
      quality -= 10;
      out = await sharp(bytes, { animated: false, pages: 1 })
        .rotate()
        .resize({
          width: MAX_EDGE,
          height: MAX_EDGE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    }

    return { bytes: out, contentType: "image/jpeg" };
  } catch (e) {
    console.error("prepareImageForVision failed", e instanceof Error ? e.message : e);
    if (bytes.byteLength > FALLBACK_MAX_BYTES) {
      throw new Error("รูปใหญ่เกิน — ส่งรูปที่เล็กกว่า");
    }
    return { bytes, contentType: fallbackContentType(contentType) };
  }
}
