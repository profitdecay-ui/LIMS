/**
 * Script để cài đặt TinyMCE vào thư mục public
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Tạo thư mục nếu chưa tồn tại
function ensureDirExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Đã tạo thư mục: ${dir}`);
  }
}

// Thư mục đích để sao chép TinyMCE
const targetDir = path.join(__dirname, 'public', 'tinymce');
ensureDirExists(targetDir);

try {
  // Cài đặt TinyMCE tạm thời
  console.log('Đang cài đặt tinymce...');
  execSync('npm install tinymce@6.8.3 --no-save');
  
  // Đường dẫn đến thư mục node_modules tinymce
  const tinymceSourceDir = path.join(__dirname, 'node_modules', 'tinymce');
  
  if (fs.existsSync(tinymceSourceDir)) {
    // Sao chép tệp JavaScript chính
    const filesToCopy = [
      'tinymce.min.js',
      'themes',
      'models',
      'icons',
      'plugins',
      'skins'
    ];
    
    filesToCopy.forEach(item => {
      const source = path.join(tinymceSourceDir, item);
      const target = path.join(targetDir, item);
      
      if (fs.existsSync(source)) {
        if (fs.lstatSync(source).isDirectory()) {
          // Sao chép thư mục đệ quy
          execSync(`cp -r "${source}" "${target}"`);
          console.log(`Đã sao chép thư mục: ${item}`);
        } else {
          // Sao chép tệp
          fs.copyFileSync(source, target);
          console.log(`Đã sao chép tệp: ${item}`);
        }
      } else {
        console.log(`Không tìm thấy: ${item}`);
      }
    });
    
    console.log('Hoàn tất cài đặt TinyMCE vào thư mục public!');
  } else {
    console.error('Không tìm thấy tinymce trong node_modules.');
  }
} catch (error) {
  console.error('Lỗi:', error);
}