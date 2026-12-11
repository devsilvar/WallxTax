// Report-only census: literal naira / NGN formatting sites. Always exits 0.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = process.argv[2] || 'src';
const patterns = [
  { name: 'literal ₦', re: /₦/g },
  { name: 'formatNgn(', re: /formatNgn\(/g },
  { name: "NGN literal", re: /['"]NGN['"]/g },
  { name: "'en-NG' locale", re: /['"]en-NG['"]/g },
];
let total = 0; const byFile = new Map();
function walk(dir){
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { if (e !== 'node_modules') walk(p); continue; }
    if (!/\.(tsx?|jsx?)$/.test(e) || /__tests__|\.test\./.test(p)) continue;
    const lines = readFileSync(p,'utf8').split(/\r?\n/);
    lines.forEach((line,i)=>{
      for (const {name,re} of patterns) { re.lastIndex=0; if (re.test(line)) {
        total++; const f=relative(process.cwd(),p);
        if(!byFile.has(f)) byFile.set(f,[]);
        byFile.get(f).push(`${i+1}: [${name}] ${line.trim().slice(0,140)}`);
      }}
    });
  }
}
walk(root);
console.log(`check-currency census: ${total} hits in ${byFile.size} files (report-only)\n`);
for (const [f,hits] of [...byFile.entries()].sort()) { console.log(f); hits.forEach(h=>console.log('  '+h)); }
process.exit(0);
