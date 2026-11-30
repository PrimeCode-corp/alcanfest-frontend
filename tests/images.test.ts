import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { partners, sponsors } from '../src/config/event.ts';

const root = join(import.meta.dirname, '..');
const pub = join(root, 'public');

/** Todos los textos de src/ e index.html, para buscar las rutas de imágenes que usa la web. */
function sources() {
  const files: string[] = [join(root, 'index.html')];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(path);
    }
  };
  walk(join(root, 'src'));
  return files.map((file) => readFileSync(file, 'utf8')).join('\n');
}

test('cada WebP que usa la web existe y tiene su AVIF (Img lo ofrece primero: si falta, la imagen no se ve)', () => {
  const used = new Set(sources().match(/\/img\/[\w./-]+\.webp/g));
  assert.ok(used.size > 0);
  for (const webp of used) {
    assert.ok(existsSync(join(pub, webp)), `falta ${webp}`);
    assert.ok(existsSync(join(pub, webp.replace(/\.webp$/, '.avif'))), `falta el AVIF de ${webp}`);
  }
});

test('cada logo de colaborador o patrocinador tiene su copia de 200 px, también en AVIF', () => {
  for (const { logo } of [...partners, ...sponsors]) {
    assert.match(logo, /-480\.webp$/, `${logo}: el nombre debe terminar en -480.webp`);
    const small = logo.replace(/-480\.webp$/, '-200');
    assert.ok(existsSync(join(pub, `${small}.webp`)), `falta ${small}.webp`);
    assert.ok(existsSync(join(pub, `${small}.avif`)), `falta ${small}.avif`);
  }
});

test('las precargas de index.html piden archivos que existen', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const links = html.match(/<link[^>]*as="image"[^>]*>/g) ?? [];
  const urls = links.flatMap((link) => {
    const set = link.match(/imagesrcset="([^"]+)"/)?.[1];
    const href = link.match(/\shref="([^"]+)"/)?.[1];
    return [...(set ? set.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]) : []), ...(href ? [href] : [])];
  });
  assert.ok(urls.length > 0);
  for (const url of urls) assert.ok(existsSync(join(pub, url)), `index.html precarga ${url}, que no existe`);
});
