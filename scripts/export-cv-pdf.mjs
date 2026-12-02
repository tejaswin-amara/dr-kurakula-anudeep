// Renders dist/cv/index.html to dist/cv/Kurakula_Anudeep_CV.pdf after `astro build`.
// Uses Playwright's Chromium when available; in minimal build containers without browser
// shared libraries (such as Cloudflare Workers Builds), generates an A4 PDF directly from src/data.
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { chromium } from "@playwright/test";

const root = process.cwd();
const dist = join(root, "dist");
const outFile = join(dist, "cv", "Kurakula_Anudeep_CV.pdf");
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function sanitizePdfText(value) {
  return String(value)
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u20B9/g, "INR ")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfString(value) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapText(text, maxChars) {
  const words = sanitizePdfText(text).split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!word) continue;
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function sortByStartDesc(items) {
  const startMonth = (period) => {
    const [m, y] = period.split(" ");
    return Number(y) * 12 + MONTHS.indexOf(m);
  };
  return [...items].sort((a, b) => startMonth(b.period) - startMonth(a.period));
}

function writeFallbackCvPdf(targetPath) {
  const dataDir = join(root, "src", "data");
  const profile = JSON.parse(readFileSync(join(dataDir, "profile.json"), "utf8"));
  const experience = sortByStartDesc(
    JSON.parse(readFileSync(join(dataDir, "experience.json"), "utf8")),
  );
  const patents = JSON.parse(readFileSync(join(dataDir, "patents.json"), "utf8"));
  const publications = JSON.parse(readFileSync(join(dataDir, "publications.json"), "utf8"))
    .filter((p) => p.listed !== false)
    .sort((a, b) => b.year - a.year || Number(Boolean(b.award)) - Number(Boolean(a.award)));

  const pages = [];
  let ops = [];
  let y = 788;
  const marginX = 54;
  const minY = 58;

  const newPage = () => {
    if (ops.length > 0) pages.push(ops.join("\n"));
    ops = [];
    y = 788;
  };

  const ensureSpace = (needed) => {
    if (y - needed < minY) newPage();
  };

  const drawLine = (text, font, size, indent = 0, lead = size + 4) => {
    ensureSpace(lead);
    ops.push(
      `BT /${font} ${size} Tf ${(marginX + indent).toFixed(1)} ${y.toFixed(1)} Td (${escapePdfString(text)}) Tj ET`,
    );
    y -= lead;
  };

  const drawParagraph = (text, font, size, maxChars, indent = 0, lead = size + 4) => {
    for (const line of wrapText(text, maxChars)) {
      drawLine(line, font, size, indent, lead);
    }
  };

  const drawHeading = (title) => {
    y -= 6;
    ensureSpace(26);
    drawLine(title, "F2", 12, 0, 14);
    ops.push(
      `0.75 w 0.8 0.84 0.84 RG ${marginX} ${(y + 8).toFixed(1)} m 541 ${(y + 8).toFixed(1)} l S 0 0 0 RG`,
    );
    y -= 4;
  };

  drawLine(sanitizePdfText(profile.name), "F2", 18, 0, 22);
  drawParagraph(`${profile.role}, ${profile.institution}`, "F1", 10.5, 92, 0, 14);
  drawParagraph(
    `${profile.location} | ${profile.email} | ORCID ${profile.orcid} | linkedin.com/in/anudeepkurakula`,
    "F3",
    8.5,
    105,
    0,
    13,
  );

  drawHeading("Biography");
  drawParagraph(profile.biography, "F1", 10, 94, 0, 13.5);

  drawHeading("Education");
  for (const edu of profile.education) {
    const thesis = edu.thesis ? ` Thesis: ${edu.thesis}.` : "";
    drawParagraph(
      `- ${edu.degree}, ${edu.institution} (${edu.period}), ${edu.grade}.${thesis}`,
      "F1",
      9.8,
      92,
      6,
      13.5,
    );
  }

  drawHeading("Academic and research experience");
  for (const item of experience) {
    ensureSpace(28);
    drawParagraph(`${item.role}, ${item.institution} (${item.period})`, "F2", 10, 90, 0, 13.5);
    for (const bullet of item.highlights) {
      drawParagraph(`- ${bullet}`, "F1", 9.5, 90, 10, 13);
    }
    y -= 3;
  }

  drawHeading("Patents");
  for (const patent of patents) {
    const label = patent.status === "granted" ? "Granted" : "Filed";
    const grant = patent.grantNo ? `; Grant No. ${patent.grantNo}` : "";
    drawParagraph(
      `- [${label}] ${patent.title}. Application No. ${patent.applicationNo}${grant} (${patent.year}).`,
      "F1",
      9.5,
      92,
      6,
      13,
    );
  }

  drawHeading("Publications");
  for (let i = 0; i < publications.length; i += 1) {
    const pub = publications[i];
    const doi = pub.doi ? `, DOI: ${pub.doi}` : "";
    const award = pub.award ? `, ${pub.award}` : "";
    const status = pub.status !== "published" ? ` (${pub.status.replace("-", " ")})` : "";
    drawParagraph(
      `${i + 1}. ${pub.authors}, "${pub.title}," ${pub.venue} (${pub.publisher}, ${pub.year})${doi}${award}${status}.`,
      "F1",
      9.5,
      92,
      6,
      13,
    );
  }

  drawHeading("Grants and awards");
  for (const rec of profile.recognition ?? []) {
    const title = rec.amount ? `${rec.title} (${rec.amount})` : rec.title;
    drawParagraph(`- ${title}: ${rec.detail}.`, "F1", 9.5, 92, 6, 13);
  }

  if (ops.length > 0) pages.push(ops.join("\n"));

  const pageKids = pages.map((_, idx) => `${7 + idx * 2} 0 R`).join(" ");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Kids [${pageKids}] /Count ${pages.length} >>\nendobj\n`,
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  for (let i = 0; i < pages.length; i += 1) {
    const stream = pages[i];
    const streamId = 6 + i * 2;
    const pageId = 7 + i * 2;
    const byteLen = Buffer.byteLength(stream, "latin1");
    objects.push(
      `${streamId} 0 obj\n<< /Length ${byteLen} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${streamId} 0 R >>\nendobj\n`,
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, Buffer.from(pdf, "latin1"));
  console.log(`CV PDF written to ${targetPath} (pure-Node A4 fallback, ${pages.length} pages)`);
}

async function renderWithPlaywright() {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = normalize(join(dist, urlPath));
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ media: "print", colorScheme: "light" });
    await page.goto(`http://127.0.0.1:${port}/cv/`, { waitUntil: "networkidle" });
    mkdirSync(dirname(outFile), { recursive: true });
    await page.pdf({
      path: outFile,
      format: "A4",
      printBackground: false,
      margin: { top: "16mm", right: "16mm", bottom: "16mm", left: "16mm" },
    });
    console.log(`CV PDF written to ${outFile}`);
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.env.WORKERS_CI) {
  writeFallbackCvPdf(outFile);
} else {
  try {
    await renderWithPlaywright();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/shared libraries|Executable doesn't exist|cannot open shared object/i.test(msg)) {
      console.warn(
        `Playwright Chromium unavailable (${msg.split("\n")[0]}); using pure-Node PDF fallback.`,
      );
      writeFallbackCvPdf(outFile);
    } else {
      throw err;
    }
  }
}
