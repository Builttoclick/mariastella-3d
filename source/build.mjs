// npm install && npm run build   bundles src/ (three.js inside) into ../site/honey-jar.js
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path';
const here = import.meta.dirname, out = path.join(here, '../site/honey-jar.js');
await esbuild.build({ entryPoints: [path.join(here, 'src/honey-jar.js')], bundle: true, minify: true, format: 'esm', target: 'es2021', outfile: out, legalComments: 'none', loader: { '.glsl': 'text' } });
const b = fs.readFileSync(out); console.log(`site/honey-jar.js  ${(b.length / 1024).toFixed(0)} KB, ${(zlib.gzipSync(b).length / 1024).toFixed(0)} KB gzip`);
