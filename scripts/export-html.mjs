// Optional portable copy. The site itself needs no bundler or web server.
// Run node scripts/export-html.mjs <output.html> from the checkout.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import './render-portfolio.mjs';

const root = new URL('../',import.meta.url);
const read = (name, encoding='utf8') => readFile(new URL(name,root),encoding);
const destination = process.argv[2];
if (!destination?.endsWith('.html') || resolve(destination) === fileURLToPath(new URL('index.html',root))) {
  throw new Error('Supply an output .html file separate from the source index.');
}

let css = await read('assets/css/styles.css');
for (const name of ['geist','geist-mono']) {
  const font = await read('assets/fonts/'+name+'.woff2','base64');
  const license = await read('assets/fonts/'+name+'-license.txt');
  css = '/*\n'+license+'\n*/\n'+css.replace('../fonts/'+name+'.woff2','data:font/woff2;base64,'+font);
}
const mark = await read('assets/images/fan.svg','base64');
let html = (await read('index.html'))
  .replaceAll('assets/images/fan.svg','data:image/svg+xml;base64,'+mark)
  .replace(/^  <link rel="preload".*\n/m,'')
  .replace('<link rel="stylesheet" href="assets/css/styles.css">',()=>'<style>\n'+css+'</style>');
for (const [,tag,url] of html.matchAll(/(<link rel="stylesheet" href="(assets\/css\/[^"]+)">)/g)) {
  const extra = await read(url);
  html = html.replace(tag,()=>'<style>\n'+extra+'</style>');
}
for (const [,tag,src] of html.matchAll(/(  <script defer src="(assets\/js\/[^"]+)"><\/script>\n)/g)) {
  const js = await read(src);
  html = html.replace(tag,'').replace('</body>',()=>'<script>\n'+js+'</script>\n</body>');
}
await writeFile(destination,html);
