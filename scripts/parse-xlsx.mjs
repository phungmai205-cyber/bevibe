import fs from 'node:fs';
import path from 'node:path';

const xlDir = path.resolve('temp_xlsx/xl');

if (!fs.existsSync(xlDir)) {
  console.log('xlDir not found yet');
  process.exit(1);
}

// 1. Read shared strings
console.log('Reading shared strings...');
const ssFile = path.join(xlDir, 'sharedStrings.xml');
let sharedStrings = [];
if (fs.existsSync(ssFile)) {
  const ssXml = fs.readFileSync(ssFile, 'utf8');
  // Match <si>...</si>
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
  let match;
  while ((match = siRegex.exec(ssXml)) !== null) {
    const siContent = match[1];
    // extract all <t ...>text</t>
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
    let textParts = [];
    let tMatch;
    while ((tMatch = tRegex.exec(siContent)) !== null) {
      textParts.push(tMatch[1]);
    }
    // decode html entities
    let text = textParts.join('');
    text = text.replace(/&amp;/g, '&')
               .replace(/&lt;/g, '<')
               .replace(/&gt;/g, '>')
               .replace(/&quot;/g, '"')
               .replace(/&apos;/g, "'");
    sharedStrings.push(text);
  }
}
console.log(`Loaded ${sharedStrings.length} shared strings.`);

// 2. Read workbook.xml to get sheet names
const wbFile = path.join(xlDir, 'workbook.xml');
const wbXml = fs.readFileSync(wbFile, 'utf8');
const sheetRegex = /<sheet\b[^>]*name="([^"]+)"[^>]*sheetId="([^"]+)"[^>]*(?:r:id="([^"]+)")?[^>]*\/?>/gi;
let sheets = [];
let sm;
while ((sm = sheetRegex.exec(wbXml)) !== null) {
  sheets.push({ name: sm[1], sheetId: sm[2], rId: sm[3] });
}

// Read relationships
const relsFile = path.join(xlDir, '_rels/workbook.xml.rels');
const relsXml = fs.readFileSync(relsFile, 'utf8');
const relRegex = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/?>/gi;
const relMap = {};
let rm;
while ((rm = relRegex.exec(relsXml)) !== null) {
  relMap[rm[1]] = rm[2];
}

console.log('Found sheets:', sheets.length);
sheets.forEach(s => console.log(`- ${s.name} (id: ${s.sheetId}, target: ${relMap[s.rId]})`));

// 3. Parse each sheet
const result = {};

for (const s of sheets) {
  let target = relMap[s.rId] || `worksheets/sheet${s.sheetId}.xml`;
  const sheetPath = path.resolve(xlDir, target);
  if (!fs.existsSync(sheetPath)) {
    console.log(`Sheet file not found: ${sheetPath}`);
    continue;
  }
  const sheetXml = fs.readFileSync(sheetPath, 'utf8');
  
  // parse rows
  const rowRegex = /<row\b[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/gi;
  let rows = [];
  let rowMatch;
  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowNum = parseInt(rowMatch[1], 10);
    const rowContent = rowMatch[2];
    
    // parse cells: <c r="A1" t="s"><v>123</v></c> or <c r="B1"><v>val</v></c> or <c r="C1" t="inlineStr"><is><t>val</t></is></c>
    const cellRegex = /<c\b[^>]*r="([A-Z]+)(\d+)"(?:[^>]*t="([^"]+)")?[^>]*>([\s\S]*?)<\/c>/gi;
    let cells = {};
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
      const col = cellMatch[1];
      const type = cellMatch[3];
      const inner = cellMatch[4];
      let val = '';
      if (type === 's') {
        const vMatch = /<v>(\d+)<\/v>/i.exec(inner);
        if (vMatch) {
          const idx = parseInt(vMatch[1], 10);
          val = sharedStrings[idx] || '';
        }
      } else if (type === 'inlineStr') {
        const tMatch = /<t\b[^>]*>([\s\S]*?)<\/t>/i.exec(inner);
        if (tMatch) val = tMatch[1];
      } else {
        const vMatch = /<v>([\s\S]*?)<\/v>/i.exec(inner);
        if (vMatch) val = vMatch[1];
      }
      cells[col] = val.trim();
    }
    rows.push({ rowNum, cells });
  }
  result[s.name] = rows;
  console.log(`Sheet "${s.name}": parsed ${rows.length} rows`);
}

fs.writeFileSync('scripts/parsed-sheet-data.json', JSON.stringify(result, null, 2), 'utf8');
console.log('Saved data to scripts/parsed-sheet-data.json');
