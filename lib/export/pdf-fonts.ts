import { Font } from "@react-pdf/renderer";
import path from "path";

let registered = false;

export function ensurePdfFonts() {
  if (registered) return;
  const regular = path.join(process.cwd(), "assets/fonts/Sarabun-Regular.ttf");
  const bold = path.join(process.cwd(), "assets/fonts/Sarabun-Bold.ttf");
  Font.register({
    family: "Sarabun",
    fonts: [
      { src: regular, fontWeight: 400 },
      { src: bold, fontWeight: 700 },
    ],
  });
  registered = true;
}

export function pdfBrandIconPath() {
  return path.join(process.cwd(), "public/brand/fitkub-line-oa-icon.png");
}
