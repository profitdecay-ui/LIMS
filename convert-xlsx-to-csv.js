import xlsx from 'xlsx';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Lấy đường dẫn thư mục hiện tại trong ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đường dẫn đến file XLSX
const xlsxFilePath = path.join(__dirname, 'attached_assets', 'ChatDoiChieu_cleaned.xlsx');

// Đường dẫn đến file CSV đầu ra
const csvFilePath = path.join(__dirname, 'attached_assets', 'ChatDoiChieu_cleaned.csv');

// Đọc file XLSX
const workbook = xlsx.readFile(xlsxFilePath);

// Lấy sheet đầu tiên
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Chuyển đổi sheet thành CSV
const csvContent = xlsx.utils.sheet_to_csv(worksheet);

// Ghi nội dung vào file CSV
fs.writeFileSync(csvFilePath, csvContent);

console.log(`Đã chuyển đổi file ${xlsxFilePath} thành ${csvFilePath}`);