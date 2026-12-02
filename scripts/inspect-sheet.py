import zipfile
import xml.etree.ElementTree as ET
import os
import json

def parse_xlsx(file_path):
    with zipfile.ZipFile(file_path, 'r') as z:
        # Read workbook.xml to get sheet names
        wb_xml = z.read('xl/workbook.xml')
        wb_tree = ET.fromstring(wb_xml)
        
        sheets = []
        for sheet in wb_tree.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheet'):
            name = sheet.attrib.get('name')
            sheet_id = sheet.attrib.get('sheetId')
            r_id = sheet.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
            sheets.append({'name': name, 'id': sheet_id, 'rId': r_id})
        
        print("Sheets found:", len(sheets))
        for s in sheets:
            print(f"- {s['name']} (ID: {s['id']})")
            
        # Read shared strings if exists
        shared_strings = []
        if 'xl/sharedStrings.xml' in z.namelist():
            ss_xml = z.read('xl/sharedStrings.xml')
            ss_tree = ET.fromstring(ss_xml)
            for si in ss_tree.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si'):
                text = "".join([t.text for t in si.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t') if t.text])
                shared_strings.append(text)
        print(f"Total shared strings: {len(shared_strings)}")
        
        # Read first few rows of each sheet
        # find relationships
        rels_xml = z.read('xl/_rels/workbook.xml.rels')
        rels_tree = ET.fromstring(rels_xml)
        rel_map = {}
        for rel in rels_tree.findall('.//{http://schemas.openxmlformats.org/package/2006/relationships}Relationship'):
            rel_map[rel.attrib.get('Id')] = rel.attrib.get('Target')
            
        sheet_data = {}
        for s in sheets:
            target = rel_map.get(s['rId'])
            if not target.startswith('xl/'):
                target = 'xl/' + target.lstrip('/')
            if target in z.namelist():
                ws_xml = z.read(target)
                ws_tree = ET.fromstring(ws_xml)
                rows = []
                for row_el in ws_tree.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row'):
                    row_data = []
                    for c in row_el.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c'):
                        t = c.attrib.get('t')
                        v_el = c.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v')
                        val = ""
                        if v_el is not None and v_el.text:
                            if t == 's':
                                idx = int(v_el.text)
                                val = shared_strings[idx] if idx < len(shared_strings) else ""
                            else:
                                val = v_el.text
                        elif t == 'inlineStr':
                            is_t = c.find('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')
                            if is_t is not None and is_t.text:
                                val = is_t.text
                        row_data.append(val)
                    if any(row_data):
                        rows.append(row_data)
                sheet_data[s['name']] = rows
                print(f"Sheet '{s['name']}': {len(rows)} non-empty rows")
                if rows:
                    print(f"  Header/Row 1 (first 5 cols): {rows[0][:5]}")
                    if len(rows) > 1:
                        print(f"  Row 2 (first 5 cols): {rows[1][:5]}")
        
        with open('scripts/parsed_sheet.json', 'w', encoding='utf-8') as f:
            json.dump(sheet_data, f, ensure_ascii=False, indent=2)
        print("Wrote scripts/parsed_sheet.json")

if __name__ == '__main__':
    parse_xlsx('temp_sheet.xlsx')
