/**
 * Script để cài đặt Quill vào thư mục public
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

// Thư mục đích để sao chép Quill
const targetDir = path.join(__dirname, 'public', 'quill');
ensureDirExists(targetDir);

try {
  // Đường dẫn đến thư mục node_modules quill
  const quillSourceDir = path.join(__dirname, 'node_modules', 'quill', 'dist');
  
  if (fs.existsSync(quillSourceDir)) {
    // Sao chép tệp JavaScript chính và các theme
    const filesToCopy = [
      'quill.min.js',
      'quill.js',
      'quill.core.js',
      'quill.core.min.js',
      'quill.bubble.css',
      'quill.snow.css',
      'quill.core.css'
    ];
    
    // Tạo thư mục cho theme
    ensureDirExists(path.join(targetDir, 'themes'));
    
    filesToCopy.forEach(item => {
      const source = path.join(quillSourceDir, item);
      const target = path.join(targetDir, item);
      
      if (fs.existsSync(source)) {
        // Sao chép tệp
        fs.copyFileSync(source, target);
        console.log(`Đã sao chép tệp: ${item}`);
      } else {
        console.log(`Không tìm thấy: ${item}`);
      }
    });
    
    // Sao chép thư mục ui
    const sourceUIDir = path.join(quillSourceDir, 'ui');
    const targetUIDir = path.join(targetDir, 'ui');
    
    if (fs.existsSync(sourceUIDir)) {
      ensureDirExists(targetUIDir);
      execSync(`cp -r "${sourceUIDir}"/* "${targetUIDir}"/`);
      console.log(`Đã sao chép thư mục: ui`);
    }
    
    // Sao chép thư mục fonts nếu có
    const sourceFontsDir = path.join(quillSourceDir, 'assets/fonts');
    const targetFontsDir = path.join(targetDir, 'assets/fonts');
    
    if (fs.existsSync(sourceFontsDir)) {
      ensureDirExists(path.join(targetDir, 'assets'));
      ensureDirExists(targetFontsDir);
      execSync(`cp -r "${sourceFontsDir}"/* "${targetFontsDir}"/`);
      console.log(`Đã sao chép thư mục: assets/fonts`);
    }
    
    // Sao chép các module bổ sung
    const modulesToCopy = [
      'quill-better-table',
      'quill-image-resize-module-react'
    ];
    
    modulesToCopy.forEach(moduleName => {
      const moduleSourceDir = path.join(__dirname, 'node_modules', moduleName, 'dist');
      if (fs.existsSync(moduleSourceDir)) {
        const moduleTargetDir = path.join(targetDir, 'modules', moduleName);
        ensureDirExists(moduleTargetDir);
        
        // Sao chép tất cả các tệp trong thư mục dist
        fs.readdirSync(moduleSourceDir).forEach(file => {
          const source = path.join(moduleSourceDir, file);
          const target = path.join(moduleTargetDir, file);
          
          if (fs.lstatSync(source).isDirectory()) {
            execSync(`cp -r "${source}" "${target}"`);
          } else {
            fs.copyFileSync(source, target);
          }
        });
        
        console.log(`Đã sao chép module: ${moduleName}`);
      } else {
        console.log(`Không tìm thấy module: ${moduleName}`);
      }
    });
    
    console.log('Hoàn tất cài đặt Quill vào thư mục public!');
  } else {
    console.error('Không tìm thấy quill trong node_modules.');
  }
} catch (error) {
  console.error('Lỗi:', error);
}