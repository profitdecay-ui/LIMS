/**
 * Script để chạy migration thêm các trường phân loại hoạt chất
 */

// Import migration
import { main } from './db-migrations/add-active-ingredient-type.js';

main().then(() => {
  console.log('Đã chạy xong migration cho phân loại hoạt chất!');
}).catch(error => {
  console.error('Lỗi khi chạy migration:', error);
  process.exit(1);
});