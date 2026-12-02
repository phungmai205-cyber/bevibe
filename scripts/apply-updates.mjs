import fs from 'node:fs';
import * as trans from '../assets/js/translations.js';

const resolvedMapping = JSON.parse(fs.readFileSync('scripts/resolved-mapping.json', 'utf8'));

function parseIngredients(rawIng) {
  if (!rawIng || typeof rawIng !== 'string') return [];
  const parts = [];
  let current = '';
  let inParen = 0;
  for (let i = 0; i < rawIng.length; i++) {
    const char = rawIng[i];
    if (char === '(') inParen++;
    else if (char === ')') inParen--;
    
    if (char === ',' && inParen === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());

  return parts.map(part => {
    const match = part.match(/^(.*?)\s*\((.*?)\)$/);
    if (match) {
      return {
        name: match[1].trim(),
        desc: match[2].trim()
      };
    }
    return {
      name: part.trim(),
      desc: ''
    };
  });
}

function parseBenefits(rawBenefits) {
  if (!rawBenefits || typeof rawBenefits !== 'string') return [];
  let lines = rawBenefits.split(/\r?\n/).map(l => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
  if (lines.length === 1) {
    lines = lines[0].split(/(?<=\.)\s+/).map(s => s.trim()).filter(Boolean);
  }
  return lines;
}

function formatUsage(rawUsage) {
  if (!rawUsage) return '';
  return rawUsage.trim();
}

// Clone data objects
const brandsData = JSON.parse(JSON.stringify(trans.brandsData));
const tpcnData = JSON.parse(JSON.stringify(trans.tpcnData));
const i18nData = JSON.parse(JSON.stringify(trans.i18nData));
const servicesDetailsData = JSON.parse(JSON.stringify(trans.servicesDetailsData));

let updatedCount = 0;

// Update brandsData
for (const brand of brandsData) {
  if (brand.productsVi) {
    for (const p of brand.productsVi) {
      if (resolvedMapping[p.id]) {
        const sheet = resolvedMapping[p.id];
        p.ingredients = parseIngredients(sheet.ingredients);
        p.benefits = parseBenefits(sheet.benefits);
        p.usage = formatUsage(sheet.usage);
        if (sheet.spec && !p.spec.includes(sheet.spec)) {
          p.spec = sheet.spec;
        }
        // Update desc to match benefits overview if helpful
        if (sheet.benefits) {
          const firstSentence = sheet.benefits.split(/(?<=\.)\s+/)[0];
          if (firstSentence && firstSentence.length > 20) {
            p.desc = firstSentence;
          }
        }
        updatedCount++;
        console.log(`[UPDATED] Brand product: ${p.id} (${p.name})`);
      }
    }
  }
}

// Update tpcnData
for (const brand of tpcnData) {
  if (brand.productsVi) {
    for (const p of brand.productsVi) {
      if (resolvedMapping[p.id]) {
        const sheet = resolvedMapping[p.id];
        p.ingredients = parseIngredients(sheet.ingredients);
        p.benefits = parseBenefits(sheet.benefits);
        p.usage = formatUsage(sheet.usage);
        if (sheet.spec) {
          p.spec = sheet.spec;
        }
        if (sheet.benefits) {
          const firstSentence = sheet.benefits.split(/(?<=\.)\s+/)[0];
          if (firstSentence && firstSentence.length > 20) {
            p.desc = firstSentence;
          }
        }
        updatedCount++;
        console.log(`[UPDATED] TPCN product: ${p.id} (${p.name})`);
      }
    }
  }
}

console.log(`Total products updated: ${updatedCount}`);

// Generate new translations.js content
const newContent = `/**
 * beVIBE - Bilingual Data & Dictionary
 * Vietnamese (vi) & Korean (ko)
 * Enriched with Product Videos, Detailed Ingredients & Benefits
 * Updated from Google Drive Master Data Spreadsheet
 */
export const i18nData = ${JSON.stringify(i18nData, null, 2)};

export const brandsData = ${JSON.stringify(brandsData, null, 2)};

export const servicesDetailsData = ${JSON.stringify(servicesDetailsData, null, 2)};

if (typeof window !== 'undefined') {
  window.i18nData = i18nData;
  window.brandsData = brandsData;
  window.servicesDetailsData = servicesDetailsData;
}

export const tpcnData = ${JSON.stringify(tpcnData, null, 2)};

if (typeof window !== 'undefined') {
  window.tpcnData = tpcnData;
}
`;

// Backup old translations.js
fs.copyFileSync('assets/js/translations.js', 'assets/js/translations.backup.js');
console.log('Created backup: assets/js/translations.backup.js');

// Write new file
fs.writeFileSync('assets/js/translations.js', newContent, 'utf8');
console.log('Successfully wrote updated assets/js/translations.js');
