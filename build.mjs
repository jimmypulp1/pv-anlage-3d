// Baut aus src/ eine einzige Datei index.html, die ohne Internet laeuft.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const { outputFiles } = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'inline' });
const js = outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('index.html', readFileSync('src/seite.html', 'utf8').replace('/*SKRIPT*/', () => js));
console.log('index.html', Math.round(js.length / 1024), 'KB');
