import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname);
const ARTIFACTS = "/opt/cursor/artifacts/line-rich-menu";
const CELLS = ["summary", "plan", "camera", "exercise", "weight", "app"];

async function shot(page, fileUrl, outPath, size) {
  await page.setViewportSize(size);
  await page.goto(fileUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.screenshot({
    path: outPath,
    type: "png",
    clip: { x: 0, y: 0, width: size.width, height: size.height },
  });
  console.log("wrote", outPath);
}

async function main() {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  const size = { width: 2500, height: 1686 };

  const largeOut = path.join(OUT, "fitkub-rich-menu-large-2500x1686.png");
  await shot(page, `file://${path.join(OUT, "rich-menu-large.html")}`, largeOut, size);
  fs.copyFileSync(largeOut, path.join(ARTIFACTS, "fitkub-rich-menu-large-2500x1686.png"));

  const heroOut = path.join(OUT, "fitkub-rich-menu-hero-2500x1686.png");
  await shot(page, `file://${path.join(OUT, "rich-menu-hero.html")}`, heroOut, size);
  fs.copyFileSync(heroOut, path.join(ARTIFACTS, "fitkub-rich-menu-hero-2500x1686.png"));

  const cellHtml = path.join(OUT, "rich-menu-cell.html");
  for (const key of CELLS) {
    const out = path.join(OUT, `cell-${key}-833x843.png`);
    await shot(page, `file://${cellHtml}?cell=${key}`, out, {
      width: 833,
      height: 843,
    });
    fs.copyFileSync(out, path.join(ARTIFACTS, `cell-${key}-833x843.png`));
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
