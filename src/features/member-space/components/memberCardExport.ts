/**
 * Export de la carte membre. Les formats sont une simple liste (EXPORT_FORMATS) :
 * pour en ajouter un, on ajoute une entrée avec sa couleur et sa fonction `run`,
 * et il apparaît tout seul autour du bouton Télécharger.
 *
 * Dépendances natives : react-native-view-shot (capture de la carte à 300 dpi) et
 * react-native-blob-util (écriture du fichier, copie dans Téléchargements).
 * Le PDF est construit ici sans bibliothèque : une page A4, la carte à sa taille
 * réelle (85,6 × 54 mm) avec des traits de coupe.
 */

import type {RefObject} from 'react';
import {memberCardPalette as pal} from '@shared/designsystem';
import type {CardViewRef} from './MemberCard';
import {captureRef} from 'react-native-view-shot';
import RNBlobUtil from 'react-native-blob-util';

/** 85,6 × 54 mm à 300 dpi. */
const PX_W = 1011;
const PX_H = 638;

export type ExportContext = {
  cardRef: RefObject<CardViewRef | null>;
  fileBase: string;
};

export type ExportFormat = {
  id: string;
  label: string;
  /** Couleur du coin plié de la pastille. */
  color: string;
  mime: string;
  ext: string;
  run: (ctx: ExportContext) => Promise<string>;
};

/* ---------------- PDF minimal (une image JPEG sur une page A4) ---------------- */

const enc = (s: string) => {
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    a[i] = s.charCodeAt(i) & 0xff;
  }
  return a;
};

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(
      null,
      Array.from(bytes.subarray(i, i + chunk)) as unknown as number[],
    );
  }
  return btoa(bin);
}

/** Lit la taille réelle du JPEG (marqueur SOF), pour ne jamais déformer l'image. */
function jpegSize(b: Uint8Array): {w: number; h: number} {
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return {h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8]};
    }
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return {w: PX_W, h: PX_H};
}

function buildPdf(jpeg: Uint8Array): Uint8Array {
  const {w, h} = jpegSize(jpeg);
  const MM = 72 / 25.4;
  const cw = 85.6 * MM;
  const ch = 54 * MM;
  const x = (595.28 - cw) / 2;
  const y = 841.89 - 56.7 - ch;
  const f = (n: number) => n.toFixed(2);

  // Traits de coupe à 3 mm du bord de la carte, longueur 4 mm.
  const g = 3 * MM;
  const l = 4 * MM;
  const x2 = x + cw;
  const y2 = y + ch;
  const marks = [
    [x - g, y, x - g - l, y],
    [x, y - g, x, y - g - l],
    [x2 + g, y, x2 + g + l, y],
    [x2, y - g, x2, y - g - l],
    [x - g, y2, x - g - l, y2],
    [x, y2 + g, x, y2 + g + l],
    [x2 + g, y2, x2 + g + l, y2],
    [x2, y2 + g, x2, y2 + g + l],
  ]
    .map(([a, b, c, d]) => `${f(a)} ${f(b)} m ${f(c)} ${f(d)} l S`)
    .join('\n');
  const content = `0.3 w 0 G\n${marks}\nq ${f(cw)} 0 0 ${f(ch)} ${f(x)} ${f(y)} cm /Im0 Do Q\n`;

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (u: Uint8Array) => {
    parts.push(u);
    len += u.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = len;
    push(enc(`${n} 0 obj\n${body}\nendobj\n`));
  };

  push(enc('%PDF-1.4\n'));
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>',
  );
  obj(4, `<< /Length ${content.length} >>\nstream\n${content}endstream`);
  offsets[5] = len;
  push(
    enc(
      `5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    ),
  );
  push(jpeg);
  push(enc('\nendstream\nendobj\n'));

  const xref = len;
  let table = 'xref\n0 6\n0000000000 65535 f \n';
  for (let n = 1; n <= 5; n++) {
    table += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  }
  push(enc(`${table}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));

  const out = new Uint8Array(len);
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

/* ---------------- Fichier → dossier Téléchargements ---------------- */

async function saveToDownloads(
  srcPath: string,
  name: string,
  mime: string,
): Promise<string> {
  await RNBlobUtil.MediaCollection.copyToMediaStore(
    {name, parentFolder: '', mimeType: mime},
    'Download',
    srcPath,
  );
  return name;
}

const tmp = (file: string) => `${RNBlobUtil.fs.dirs.CacheDir}/${file}`;

/* ---------------- Formats disponibles ---------------- */

export const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: 'pdf',
    label: 'PDF',
    color: pal.formatPdf,
    mime: 'application/pdf',
    ext: 'pdf',
    run: async ({cardRef, fileBase}) => {
      const b64 = await captureRef(cardRef, {
        format: 'jpg',
        quality: 1,
        result: 'base64',
        width: PX_W,
        height: PX_H,
      });
      const pdf = bytesToB64(buildPdf(b64ToBytes(b64)));
      const name = `${fileBase}.pdf`;
      const path = tmp(name);
      await RNBlobUtil.fs.writeFile(path, pdf, 'base64');
      return saveToDownloads(path, name, 'application/pdf');
    },
  },
  {
    id: 'png',
    label: 'PNG',
    color: pal.formatPng,
    mime: 'image/png',
    ext: 'png',
    run: async ({cardRef, fileBase}) => {
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
        width: PX_W,
        height: PX_H,
      });
      const name = `${fileBase}.png`;
      return saveToDownloads(uri.replace(/^file:\/\//, ''), name, 'image/png');
    },
  },
];
