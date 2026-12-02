import fs from 'node:fs';

const sheetData = JSON.parse(fs.readFileSync('scripts/parsed-sheet-data.json', 'utf8'));

// Extract all products from the sheet
const sheetProducts = [];

for (const [sheetName, rows] of Object.entries(sheetData)) {
  if (sheetName.includes('Tong_Quan') || sheetName.includes('Quy_Chuan')) continue;
  
  // Find header row (usually row with "Tên sản phẩm" or "Thành phần chính")
  let headerRow = null;
  let headerIdx = -1;
  for (let i = 0; i < rows.length; i++) {
    const vals = Object.values(rows[i].cells).join(' ');
    if (vals.includes('Tên sản phẩm') || vals.includes('Thành phần')) {
      headerRow = rows[i].cells;
      headerIdx = i;
      break;
    }
  }
  
  console.log(`Sheet "${sheetName}": header at index ${headerIdx}`);
  if (headerRow) {
    console.log('Headers:', headerRow);
  }
  
  // Find column letters for key fields
  let nameCol = 'B';
  let ingCol = 'F';
  let benefitCol = 'G';
  let usageCol = 'H';
  let skuCol = 'L';
  let skinCol = 'M';
  
  if (headerRow) {
    for (const [col, title] of Object.entries(headerRow)) {
      const t = title.toLowerCase();
      if (t.includes('tên sản phẩm')) nameCol = col;
      else if (t.includes('thành phần')) ingCol = col;
      else if (t.includes('công dụng')) benefitCol = col;
      else if (t.includes('hướng dẫn sử dụng')) usageCol = col;
      else if (t.includes('mã sku')) skuCol = col;
      else if (t.includes('loại da')) skinCol = col;
    }
  }
  
  // Now extract product rows
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const cells = rows[i].cells;
    const name = cells[nameCol];
    if (!name || name.trim() === '' || name.toLowerCase().includes('tổng hợp') || name.toLowerCase().includes('chính sách')) continue;
    
    sheetProducts.push({
      sheet: sheetName,
      rowNum: rows[i].rowNum,
      name: name.trim(),
      ingredients: (cells[ingCol] || '').trim(),
      benefits: (cells[benefitCol] || '').trim(),
      usage: (cells[usageCol] || '').trim(),
      sku: (cells[skuCol] || '').trim(),
      skinType: (cells[skinCol] || '').trim(),
      fullRow: cells
    });
  }
}

console.log(`\nTotal products extracted from sheet: ${sheetProducts.length}`);
sheetProducts.forEach((p, idx) => {
  console.log(`${idx + 1}. [${p.sheet}] ${p.name} | SKU: ${p.sku}`);
  console.log(`   - Thành phần: ${p.ingredients.slice(0, 80)}...`);
  console.log(`   - Công dụng: ${p.benefits.slice(0, 80)}...`);
  console.log(`   - HDSD: ${p.usage.slice(0, 80)}...`);
});

fs.writeFileSync('scripts/extracted-sheet-products.json', JSON.stringify(sheetProducts, null, 2), 'utf8');
