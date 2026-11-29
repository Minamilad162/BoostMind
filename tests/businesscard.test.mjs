import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../public/bussinescard/index.html',import.meta.url),'utf8');
const css=await readFile(new URL('../public/bussinescard/card.css',import.meta.url),'utf8');
for(const expected of ['Bishoy Samuel','0127 312 2991','tel:+201273122991','https://wa.me/201273122991','mailto:info@boostmind-tech.com','https://boostmind-tech.com/','Software built','around your<br>business','/brand/boostmind-logo.webp','/brand/boostmind-mark.webp','Software','Automation','Analytics']) assert.ok(html.includes(expected),expected);
assert.ok(!html.includes('QR Code')&&!html.includes('Your team, your process')&&!html.includes('Solution Architect'));
assert.ok(css.includes('@keyframes card-float')&&css.includes('prefers-reduced-motion'));
assert.ok(!html.includes('c4d-scroll-engine'));
console.log('Digital business card: PASS');
