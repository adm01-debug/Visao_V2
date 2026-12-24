#!/usr/bin/env node
// Gera public/og-image.png (1200x630) e public/twitter-image.png (1200x600),
// referenciados em index.html:32,55. Sem dependencia: usa SVG + rasteriza com
// Chromium do Playwright (devDependency ja presente) e so escreve os PNGs.
// Uso: node scripts/gen-og-image.mjs
import { chromium } from 'playwright';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TITULO = 'VISÃO';
const SUB = 'Sistema de Vigilância Inteligente';
const DESC = 'Monitoramento de câmeras com IA: tempo real, eventos e alertas.';

const svg = (
  w,
  h
) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <g transform="translate(${w / 2 - 70}, ${h < 630 ? 150 : 165})">
    <rect width="140" height="140" rx="28" fill="#6366f1"/>
    <circle cx="70" cy="70" r="38" fill="none" stroke="#fff" stroke-width="9"/>
    <circle cx="70" cy="70" r="12" fill="#fff"/>
  </g>
  <text x="${w / 2}" y="${h < 630 ? 400 : 420}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif"
    font-size="96" font-weight="bold" fill="#f8fafc">${TITULO}</text>
  <text x="${w / 2}" y="${h < 630 ? 465 : 485}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif"
    font-size="38" fill="#c7d2fe">${SUB}</text>
  <text x="${w / 2}" y="${h < 630 ? 535 : 565}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif"
    font-size="28" fill="#94a3b8">${DESC}</text>
</svg>`;

const alvos = [
  { arquivo: 'public/og-image.png', w: 1200, h: 630 },
  { arquivo: 'public/twitter-image.png', w: 1200, h: 600 },
];

/** Reduz o PNG para palette 256 via Pillow (opcional: sem python/Pillow usa o original). */
async function otimizarPng(png, w, h) {
  const entrada = join(tmpdir(), `og-${w}x${h}.png`);
  const saida = join(tmpdir(), `og-${w}x${h}-p.png`);
  await writeFile(entrada, png);
  await new Promise((resolve, reject) => {
    execFile(
      'python3',
      [
        '-c',
        'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").quantize(256,method=Image.MEDIANCUT).save(sys.argv[2],optimize=True)',
        entrada,
        saida,
      ],
      (err) => (err ? reject(err) : resolve())
    );
  });
  return readFile(saida);
}

await mkdir('public', { recursive: true });
const browser = await chromium.launch();
try {
  // Palette 2048 (256 cores): preview social nao precisa de mais e o PNG cai
  // para ~40 KB (antes ~250 KB por arquivo).
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  for (const { arquivo, w, h } of alvos) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><body style="margin:0">${svg(w, h)}</body></html>`, {
      waitUntil: 'load',
    });
    const png = await page.screenshot({ type: 'png' });
    // Reamostra para 256 cores (preview social nao precisa de mais): ~250 KB -> ~40 KB.
    const otimizado = await otimizarPng(png, w, h).catch(() => png);
    await writeFile(arquivo, otimizado);
    console.log(`${arquivo} ${w}x${h} ${png.length} -> ${otimizado.length} bytes`);
  }
} finally {
  await browser.close();
}
