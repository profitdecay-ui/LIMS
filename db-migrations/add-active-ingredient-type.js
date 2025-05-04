/**
 * Migration để thêm các trường cho phân loại hoạt chất (hóa dược/đông dược)
 */

import Database from 'better-sqlite3';
const sqlite = new Database('./pharma_lims.sqlite');

export async function main() {
  console.log('Bắt đầu migration để thêm các trường phân loại hoạt chất...');

  try {
    // Kiểm tra cột type đã tồn tại hay chưa
    const typeColumnExists = sqlite.prepare("PRAGMA table_info(active_ingredients)").all()
      .some(column => column.name === 'type');
    
    // Kiểm tra cột latin_name đã tồn tại hay chưa
    const latinNameColumnExists = sqlite.prepare("PRAGMA table_info(active_ingredients)").all()
      .some(column => column.name === 'latin_name');

    // Thêm cột type nếu chưa tồn tại
    if (!typeColumnExists) {
      console.log('Thêm cột type vào bảng active_ingredients...');
      sqlite.prepare("ALTER TABLE active_ingredients ADD COLUMN type TEXT DEFAULT 'chemical'").run();
      console.log('Đã thêm cột type thành công!');
    } else {
      console.log('Cột type đã tồn tại, bỏ qua.');
    }

    // Thêm cột latin_name nếu chưa tồn tại
    if (!latinNameColumnExists) {
      console.log('Thêm cột latin_name vào bảng active_ingredients...');
      sqlite.prepare("ALTER TABLE active_ingredients ADD COLUMN latin_name TEXT").run();
      console.log('Đã thêm cột latin_name thành công!');
    } else {
      console.log('Cột latin_name đã tồn tại, bỏ qua.');
    }

    console.log('Migration hoàn tất thành công!');
    return true;
  } catch (error) {
    console.error('Lỗi khi thực hiện migration:', error);
    throw error;
  }
}