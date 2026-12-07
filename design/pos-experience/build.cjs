// Generate only the design preview; never rewrites application files.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const sprite = read('icons.svg').replace('<svg ', '<svg class="sprite" aria-hidden="true" focusable="false" ');
const output = read('preview.template.html').replace('<!-- ICON_SPRITE -->', sprite);
const target = path.join(__dirname, 'preview.html');
if (process.argv.includes('--check')) {
  if (read('preview.html') !== output) throw new Error('Preview is stale. Run node design/pos-experience/build.cjs');
  console.log('Generated preview matches source.');
} else fs.writeFileSync(target, output);
