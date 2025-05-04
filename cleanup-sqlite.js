/**
 * Script dọn dẹp file SQLite thừa và hợp nhất vào một file chính
 * Bao gồm các bước:
 * 1. Tạo backup mới cho file chính
 * 2. Xóa các file SQLite thừa không cần thiết
 * 3. Đảm bảo database hoạt động đúng với file chính
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đường dẫn đến các thư mục và file
const rootDir = __dirname;
const dataDir = path.join(rootDir, 'data');
const backupDir = path.join(rootDir, 'backup');

// Tên file database chính
const mainDbFile = path.join(rootDir, 'pharma_lims.sqlite');
const walFile = path.join(rootDir, 'pharma_lims.sqlite-wal');
const shmFile = path.join(rootDir, 'pharma_lims.sqlite-shm');
const dataDbFile = path.join(dataDir, 'pharma_lims.sqlite');
const dataDbBackupFile = path.join(dataDir, 'pharma_lims.sqlite.bak');

// Tạo thư mục backup nếu chưa tồn tại
if (!fs.existsSync(backupDir)) {
  console.log('Tạo thư mục backup...');
  fs.mkdirSync(backupDir, { recursive: true });
}

// Tạo backup mới cho file chính
const now = new Date();
const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
const backupFile = path.join(backupDir, `pharma_lims_${timestamp}.sqlite`);

try {
  // Kiểm tra xem file pharma_lims.sqlite đã tồn tại chưa
  if (fs.existsSync(mainDbFile)) {
    console.log(`Tạo backup database chính: ${backupFile}`);
    fs.copyFileSync(mainDbFile, backupFile);
    console.log('Backup thành công!');
  } else {
    console.log('File database chính không tồn tại, không thể tạo backup.');
  }

  // Xóa các file thừa trong thư mục data
  const dataFiles = ['pharmacy-lab.db', 'pharm-qa.db'];
  
  dataFiles.forEach(file => {
    const filePath = path.join(dataDir, file);
    if (fs.existsSync(filePath)) {
      console.log(`Xóa file thừa: ${filePath}`);
      fs.unlinkSync(filePath);
    }
  });

  // Xóa bản sao dư thừa trong thư mục data (nếu đã có bản chính)
  if (fs.existsSync(mainDbFile) && fs.existsSync(dataDbFile)) {
    console.log(`Xóa bản sao dư thừa: ${dataDbFile}`);
    fs.unlinkSync(dataDbFile);
  }

  console.log('Dọn dẹp hoàn tất!');
  console.log(`File database chính: ${mainDbFile}`);
  console.log(`File backup mới nhất: ${backupFile}`);
  
  // Danh sách file hiện tại trong thư mục chính
  console.log('\nDanh sách file database hiện tại:');
  
  if (fs.existsSync(mainDbFile)) {
    const stats = fs.statSync(mainDbFile);
    console.log(`- ${mainDbFile} (${(stats.size / 1024).toFixed(2)} KB)`);
  }
  
  if (fs.existsSync(walFile)) {
    const stats = fs.statSync(walFile);
    console.log(`- ${walFile} (${(stats.size / 1024).toFixed(2)} KB)`);
  }
  
  if (fs.existsSync(shmFile)) {
    const stats = fs.statSync(shmFile);
    console.log(`- ${shmFile} (${(stats.size / 1024).toFixed(2)} KB)`);
  }
  
  console.log('\nDanh sách backup:');
  const backupFiles = fs.readdirSync(backupDir)
    .filter(file => file.endsWith('.sqlite'))
    .sort()
    .reverse();
  
  backupFiles.forEach(file => {
    const filePath = path.join(backupDir, file);
    const stats = fs.statSync(filePath);
    console.log(`- ${file} (${(stats.size / 1024).toFixed(2)} KB)`);
  });
  
} catch (error) {
  console.error('Lỗi khi dọn dẹp file:', error);
}