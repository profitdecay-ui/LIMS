// Script để tạo các bảng inventory trong SQLite

import sqlite3 from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';

// Lấy đường dẫn thư mục hiện tại trong ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đường dẫn tới thư mục gốc cho database
// Do vấn đề về disk I/O, chúng ta sẽ đặt database trong thư mục gốc
const dataDir = __dirname;

// Đường dẫn tới database
const dbPath = path.join(dataDir, 'pharma_lims.sqlite');

// Kiểm tra xem file database có tồn tại không
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('Xóa file database cũ và tạo mới');
}

// Kết nối tới database
const db = sqlite3(dbPath);

// Bật chế độ ghi log cho transaction
db.pragma('journal_mode = WAL');

function createTables() {
  console.log('Bắt đầu tạo các bảng...');

  // Tạo bảng inventory_items
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      description TEXT,
      location TEXT,
      quantity REAL,
      unit TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL,
      last_updated TIMESTAMP,
      details TEXT
    )
  `);

  // Tạo bảng chemicals
  db.exec(`
    CREATE TABLE IF NOT EXISTS chemicals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stt TEXT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      entry_date DATE,
      specification TEXT,
      origin TEXT,
      batch_number TEXT,
      concentration TEXT,
      expiry_date DATE,
      delivery_person TEXT,
      receiver TEXT,
      bottle_number TEXT,
      open_date DATE,
      opener TEXT,
      note TEXT,
      sub_code TEXT,
      total_in_month TEXT,
      inventory TEXT,
      storage_condition TEXT,
      cas_number TEXT,
      purity REAL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL
    )
  `);

  // Tạo bảng reference_standards
  db.exec(`
    CREATE TABLE IF NOT EXISTS reference_standards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'primary',
      purity TEXT,
      lot_number TEXT,
      received_date DATE,
      issue_date DATE,
      exp_months INTEGER,
      expiration TEXT,
      expiry_date DATE,
      manufacturer TEXT,
      supplier TEXT,
      origin_country TEXT,
      certificate_url TEXT,
      document_number TEXT,
      quantity REAL,
      unit TEXT,
      standard_type TEXT,
      content_level TEXT,
      open_date DATE,
      location TEXT,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      storage_condition TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL
    )
  `);

  // Tạo bảng reference_standard_logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS reference_standard_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      classification TEXT,
      manufacturer TEXT,
      control_number TEXT,
      exp_date DATE,
      original_content TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      storage_location TEXT,
      reference_document TEXT,
      receive_date DATE,
      visual_inspection TEXT,
      quantity REAL,
      package_size TEXT,
      current_amount TEXT,
      inventory_date DATE,
      inventory_by TEXT,
      note TEXT,
      container_number TEXT,
      sub_code TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL
    )
  `);

  // Tạo bảng equipment
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stt TEXT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      calibration_frequency INTEGER,
      pressure_calib_frequency INTEGER,
      safety_check_frequency INTEGER,
      maintenance_frequency INTEGER,
      qualification_frequency INTEGER,
      pq_frequency INTEGER,
      january_schedule TEXT,
      february_schedule TEXT,
      march_schedule TEXT,
      april_schedule TEXT,
      may_schedule TEXT,
      june_schedule TEXT,
      july_schedule TEXT,
      august_schedule TEXT,
      september_schedule TEXT,
      october_schedule TEXT,
      november_schedule TEXT,
      december_schedule TEXT,
      is_outsourced BOOLEAN,
      responsible_person TEXT,
      calibration_date DATE,
      pressure_calib_date DATE,
      safety_check_date DATE,
      maintenance_date DATE,
      maintenance_frequency_months INTEGER,
      qualification_date DATE,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL
    )
  `);

  // Tạo bảng equipment_logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipment_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      equipment_group TEXT,
      equipment_type TEXT,
      price REAL,
      model TEXT,
      serial_number TEXT,
      year_manufacture TEXT,
      manufacturer TEXT,
      receive_date DATE,
      location TEXT,
      responsible TEXT,
      last_calibration_date DATE,
      calibration_frequency INTEGER,
      next_calibration_date DATE,
      last_pressure_calib_date DATE,
      pressure_calib_frequency INTEGER,
      next_pressure_calib_date DATE,
      last_safety_check_date DATE,
      safety_check_frequency INTEGER,
      next_safety_check_date DATE,
      last_maintenance_date DATE,
      maintenance_frequency INTEGER,
      next_maintenance_date DATE,
      last_qualification_date DATE,
      qualification_frequency INTEGER,
      next_qualification_date DATE,
      status TEXT NOT NULL DEFAULT 'active',
      note TEXT,
      supplier TEXT,
      document_number TEXT,
      delivery_method TEXT,
      receiver TEXT,
      total_usage_months TEXT,
      inventory TEXT,
      purchase_date DATE,
      install_date DATE,
      validation_frequency TEXT,
      last_validation_date DATE,
      next_validation_date DATE,
      iq_date DATE,
      oq_date DATE,
      pq_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL
    )
  `);

  // Tạo bảng standard_solutions
  db.exec(`
    CREATE TABLE IF NOT EXISTS standard_solutions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      expiryPeriod TEXT,
      usagePeriod TEXT,
      preparedBy TEXT,
      preparedDate DATE,
      referenceNumber1 TEXT,
      verifier1 TEXT,
      verificationDate1 DATE,
      referenceNumber2 TEXT,
      verifier2 TEXT,
      verificationDate2 DATE,
      referenceNumber3 TEXT,
      expiryDate DATE,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      createdBy INTEGER NOT NULL
    )
  `);

  // Tạo bảng prepared_reagents
  db.exec(`
    CREATE TABLE IF NOT EXISTS prepared_reagents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stt TEXT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      expiryMDA TEXT,
      expiryCode TEXT,
      maker TEXT,
      prepDate DATE,
      controlNumber1 TEXT,
      tester1 TEXT,
      testDate1 DATE,
      controlNumber2 TEXT,
      tester2 TEXT,
      testDate2 DATE,
      controlNumber3 TEXT,
      tester3 TEXT,
      testDate3 DATE,
      controlNumber4 TEXT,
      tester4 TEXT,
      testDate4 DATE,
      controlNumber5 TEXT,
      tester5 TEXT,
      testDate5 DATE,
      expiryDate DATE,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      createdBy INTEGER NOT NULL
    )
  `);

  console.log('Tạo các bảng hoàn tất.');
}

function importCSVData() {
  console.log('Bắt đầu import dữ liệu từ các file CSV...');

  // Hàm chuyển đổi ngày tháng từ định dạng dd/mm/yyyy sang yyyy-mm-dd
  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  // Import Hóa chất
  try {
    const chemicalsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'HoaChat_cleaned.csv'), 'utf8');
    const chemicalsRecords = parse(chemicalsData, {
      columns: true,
      skip_empty_lines: true
    });

    const insertChemical = db.prepare(`
      INSERT INTO chemicals (
        name, code, entry_date, specification, origin, batch_number, concentration, 
        expiry_date, delivery_person, receiver, bottle_number, open_date, opener, note, 
        sub_code, total_in_month, inventory, status, created_by
      ) VALUES (
        @name, @code, @entryDate, @specification, @origin, @batchNumber, @concentration, 
        @expiryDate, @deliveryPerson, @receiver, @bottleNumber, @openDate, @opener, @note, 
        @subCode, @totalInMonth, @inventory, 'active', 1
      )
    `);

    // Insert corresponding inventory items
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'chemical', 'active', @description, @quantity, @unit, 1, @details
      )
    `);

    // Bắt đầu một transaction
    const importChemicals = db.transaction(() => {
      for (const record of chemicalsRecords) {
        if (!record.name || !record.code) continue; // Bỏ qua các hàng không có tên hoặc mã
        
        // Insert into chemicals table
        insertChemical.run({
          name: record.name,
          code: record.code,
          entryDate: formatDate(record.ngaynhap),
          specification: record.quycach,
          origin: record.xuatxu,
          batchNumber: record.solo,
          concentration: record.hamluong,
          expiryDate: formatDate(record.HD),
          deliveryPerson: record.delivery_man,
          receiver: record.receiver,
          bottleNumber: record.chaiso,
          openDate: formatDate(record.ngaymo),
          opener: record.nguoimo,
          note: record.note,
          subCode: record.Sub,
          totalInMonth: record.totalinmonth,
          inventory: record.inventory
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: record.code,
          name: record.name,
          description: `${record.quycach || ''} - ${record.xuatxu || ''}`,
          quantity: parseFloat(record.quycach) || 0,
          unit: 'g',
          details: JSON.stringify(record)
        });
      }
    });

    importChemicals();
    console.log(`Import thành công ${chemicalsRecords.length} hóa chất.`);
  } catch (error) {
    console.error('Lỗi khi import dữ liệu hóa chất:', error);
  }

  // Import Thiết bị
  try {
    const equipmentData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'ThietBi_cleaned.csv'), 'utf8');
    const equipmentRecords = parse(equipmentData, {
      columns: true,
      skip_empty_lines: true
    });

    const insertEquipment = db.prepare(`
      INSERT INTO equipment (
        stt, name, code, calibration_frequency, pressure_calib_frequency, safety_check_frequency,
        maintenance_frequency, qualification_frequency, january_schedule, february_schedule,
        march_schedule, april_schedule, may_schedule, june_schedule, july_schedule,
        august_schedule, september_schedule, october_schedule, november_schedule,
        december_schedule, is_outsourced, responsible_person, note, calibration_date,
        pressure_calib_date, safety_check_date, maintenance_date, qualification_date,
        status, created_by
      ) VALUES (
        @stt, @name, @code, @calibration_frequency, @pressure_calib_frequency, @safety_check_frequency,
        @maintenance_frequency, @qualification_frequency, @january_schedule, @february_schedule,
        @march_schedule, @april_schedule, @may_schedule, @june_schedule, @july_schedule,
        @august_schedule, @september_schedule, @october_schedule, @november_schedule,
        @december_schedule, @is_outsourced, @responsible_person, @note, @calibration_date,
        @pressure_calib_date, @safety_check_date, @maintenance_date, @qualification_date,
        'active', 1
      )
    `);

    // Bắt đầu một transaction
    const importEquipment = db.transaction(() => {
      for (const record of equipmentRecords) {
        if (!record.name || !record.code) continue; // Bỏ qua các hàng không có tên hoặc mã
        
        // Chuyển đổi ngày tháng từ định dạng dd/mm/yyyy sang yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        // Xử lý các giá trị Boolean
        // SQLite chỉ chấp nhận số, chuỗi, buffer và null
        const isOutsourced = record.thueCQ === '1' ? 1 : 0;
        
        insertEquipment.run({
          stt: record.TT || null,
          name: record.name,
          code: record.code,
          calibration_frequency: parseInt(record.KDcan) || null,
          pressure_calib_frequency: parseInt(record.KDapke) || null,
          safety_check_frequency: parseInt(record.KDantoan) || null,
          maintenance_frequency: parseInt(record.HC) || null,
          qualification_frequency: parseInt(record.BT) || null,
          january_schedule: record['1'] || null,
          february_schedule: record['2'] || null,
          march_schedule: record['3'] || null,
          april_schedule: record['4'] || null,
          may_schedule: record['5'] || null,
          june_schedule: record['6'] || null,
          july_schedule: record['7'] || null,
          august_schedule: record['8'] || null,
          september_schedule: record['9'] || null,
          october_schedule: record['10'] || null,
          november_schedule: record['11'] || null,
          december_schedule: record['12'] || null,
          is_outsourced: isOutsourced,
          responsible_person: record['p-incharge'] || null,
          note: record.note || null,
          calibration_date: formatDate(record.KDcanDate),
          pressure_calib_date: formatDate(record.KDapkeDate),
          safety_check_date: formatDate(record.KDantoanDate),
          maintenance_date: formatDate(record.HCDate),
          qualification_date: formatDate(record.BTDate)
        });
      }
    });

    importEquipment();
    console.log(`Import thành công ${equipmentRecords.length} thiết bị.`);
  } catch (error) {
    console.error('Lỗi khi import dữ liệu thiết bị:', error);
  }

  // Import Chất đối chiếu
  try {
    const standardsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'ChatDoiChieu_cleaned.csv'), 'utf8');
    const standardsRecords = parse(standardsData, {
      columns: true,
      skip_empty_lines: true,
      from_line: 5 // Bỏ qua các dòng tiêu đề
    });

    const insertStandard = db.prepare(`
      INSERT INTO reference_standards (
        code, name, type, manufacturer, lot_number, expiry_date, content_level,
        status, location, note, received_date, quantity, unit, storage_condition,
        supplier, created_by
      ) VALUES (
        @code, @name, @type, @manufacturer, @lotNumber, @expiryDate, @contentLevel,
        @status, @location, @note, @receivedDate, @quantity, @unit, @storageCondition,
        @supplier, 1
      )
    `);
    
    // Insert corresponding inventory items
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'reference', 'active', @description, @quantity, @unit, 1, @details
      )
    `);

    // Bắt đầu một transaction
    const importStandards = db.transaction(() => {
      for (const record of standardsRecords) {
        // Bỏ qua các hàng không có dữ liệu
        if (!record['Mã CDC'] || !record['Tên CDC']) continue;
        
        // Chuyển đổi ngày tháng từ định dạng dd/mm/yy sang yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          
          // Xử lý trường hợp "Hiệu lực (18/07/24)"
          if (dateStr.includes('(')) {
            const match = dateStr.match(/\((\d{2})\/(\d{2})\/(\d{2})\)/);
            if (match) {
              const [_, day, month, year] = match;
              return `20${year}-${month}-${day}`;
            }
            return null;
          }
          
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          let year = parts[2];
          // Xử lý year có 2 chữ số
          if (year.length === 2) {
            year = parseInt(year) > 50 ? `19${year}` : `20${year}`;
          }
          return `${year}-${parts[1]}-${parts[0]}`;
        };

        // Insert into reference_standards table
        insertStandard.run({
          code: record['Mã CDC'],
          name: record['Tên CDC'],
          type: record['Phân loại'] || 'primary',
          manufacturer: record['Nhà sản xuất (áp dụng với CDC mua ngoài)'],
          lotNumber: record['Số kiểm soát'],
          expiryDate: formatDate(record['Ngày đánh giá lại/hết hạn']),
          contentLevel: record['Hàm lượng nguyên trạng'],
          status: record['Tình trạng'] || 'active',
          location: record['Vị trí bảo quản'],
          note: record['Ghi chú'],
          receivedDate: formatDate(record['Ngày nhập']),
          quantity: parseFloat(record['Số lượng nhập']) || null,
          unit: record['Khối lượng/đơn vị'],
          storageCondition: record['Vị trí bảo quản'],
          supplier: record['Nhà sản xuất (áp dụng với CDC mua ngoài)']
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: record['Mã CDC'],
          name: record['Tên CDC'],
          description: `${record['Phân loại'] || 'Sơ cấp'} - ${record['Hàm lượng nguyên trạng'] || ''}`,
          quantity: parseFloat(record['Số lượng nhập']) || 0,
          unit: record['Khối lượng/đơn vị'] || 'mg',
          details: JSON.stringify(record)
        });
      }
    });

    importStandards();
    console.log(`Import thành công ${standardsRecords.length} chất đối chiếu.`);
  } catch (error) {
    console.error('Lỗi khi import dữ liệu chất đối chiếu:', error);
  }

  // Import Dung dịch pha sẵn
  try {
    const solutionsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'DungDichPhaSan_cleaned.csv'), 'utf8');
    const solutionsRecords = parse(solutionsData, {
      columns: true,
      skip_empty_lines: true,
      from_line: 5 // Bỏ qua các dòng tiêu đề
    });

    const insertSolution = db.prepare(`
      INSERT INTO standard_solutions (
        name, code, expiryPeriod, usagePeriod, preparedBy, preparedDate,
        referenceNumber1, verifier1, verificationDate1, referenceNumber2,
        verifier2, verificationDate2, referenceNumber3, expiryDate, notes, 
        status, createdBy
      ) VALUES (
        @name, @code, @expiryPeriod, @usagePeriod, @preparedBy, @preparedDate,
        @referenceNumber1, @verifier1, @verificationDate1, @referenceNumber2,
        @verifier2, @verificationDate2, @referenceNumber3, @expiryDate, @notes, 
        'active', 1
      )
    `);
    
    // Insert corresponding inventory items
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'solution', 'active', @description, 1, 'unit', 1, @details
      )
    `);

    // Bắt đầu một transaction
    const importSolutions = db.transaction(() => {
      for (const record of solutionsRecords) {
        // Bỏ qua các hàng không có dữ liệu
        if (!record['Tên dung dịch chuẩn'] || !record['Mã số dung dịch chuẩn']) continue;
        
        // Chuyển đổi ngày tháng từ định dạng dd/mm/yyyy sang yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        // Insert into standard_solutions table
        insertSolution.run({
          name: record['Tên dung dịch chuẩn'],
          code: record['Mã số dung dịch chuẩn'],
          expiryPeriod: record['Hạn dùng dung dịch (tháng)'] || null,
          usagePeriod: record['Hạn dùng hệ số K (tháng)'] || null,
          preparedBy: record['Người pha'],
          preparedDate: formatDate(record['Ngày pha']),
          referenceNumber1: record['Hệ số k'],
          verifier1: record['Người kiểm tra lại lần 12'],
          verificationDate1: formatDate(record['Ngày kiểm tra lại lần1']),
          referenceNumber2: record['Hệ số k1'],
          verifier2: record['Người kiểm tra lại lần 2'],
          verificationDate2: formatDate(record['Ngày kiểm tra lại lần 2']),
          referenceNumber3: record['Hệ số k2'],
          expiryDate: formatDate(record['Ngày hết hạn']),
          notes: record['Ghi chú']
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: record['Mã số dung dịch chuẩn'],
          name: record['Tên dung dịch chuẩn'],
          description: `Người pha: ${record['Người pha'] || ''}, Hạn dùng: ${record['Hạn dùng dung dịch (tháng)'] || ''} tháng`,
          details: JSON.stringify(record)
        });
      }
    });

    importSolutions();
    console.log(`Import thành công ${solutionsRecords.length} dung dịch pha sẵn.`);
  } catch (error) {
    console.error('Lỗi khi import dữ liệu dung dịch pha sẵn:', error);
  }

  // Import Thuốc thử pha sẵn
  try {
    const reagentsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'Thuocthuphasan.csv'), 'utf8');
    const reagentsRecords = parse(reagentsData, {
      columns: true,
      skip_empty_lines: true
    });

    const insertReagent = db.prepare(`
      INSERT INTO prepared_reagents (
        stt, name, code, expiryMDA, expiryCode, maker, prepDate,
        controlNumber1, tester1, testDate1, controlNumber2, tester2, testDate2, 
        controlNumber3, tester3, testDate3, controlNumber4, tester4, testDate4,
        controlNumber5, tester5, testDate5, expiryDate, notes, status, createdBy
      ) VALUES (
        @stt, @name, @code, @expiryMDA, @expiryCode, @maker, @prepDate,
        @controlNumber1, @tester1, @testDate1, @controlNumber2, @tester2, @testDate2, 
        @controlNumber3, @tester3, @testDate3, @controlNumber4, @tester4, @testDate4,
        @controlNumber5, @tester5, @testDate5, @expiryDate, @notes, 'active', 1
      )
    `);
    
    // Insert corresponding inventory items
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'reagent', 'active', @description, 1, 'unit', 1, @details
      )
    `);

    // Bắt đầu một transaction
    const importReagents = db.transaction(() => {
      for (const record of reagentsRecords) {
        // Bỏ qua các hàng không có dữ liệu
        if (!record.name || !record.code) continue;
        
        // Chuyển đổi ngày tháng từ định dạng dd/mm/yyyy sang yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        // Insert into prepared_reagents table
        insertReagent.run({
          stt: record.STT,
          name: record.name,
          code: record.code,
          expiryMDA: record.ExpireMonths || null,
          expiryCode: record.Sub || null,
          maker: record.maker,
          prepDate: formatDate(record.PrepDate),
          controlNumber1: '1',
          tester1: record.Tester1,
          testDate1: formatDate(record.Test1_date),
          controlNumber2: '2',
          tester2: record.Tester2,
          testDate2: formatDate(record.Test2_date),
          controlNumber3: null,
          tester3: null,
          testDate3: null,
          controlNumber4: null,
          tester4: null,
          testDate4: null,
          controlNumber5: null,
          tester5: null,
          testDate5: null,
          expiryDate: formatDate(record.ExpireDate),
          notes: record.Note
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: record.code,
          name: record.name,
          description: `Người pha: ${record.maker || ''}, Hạn dùng: ${formatDate(record.ExpireDate) || ''}`,
          details: JSON.stringify(record)
        });
      }
    });

    importReagents();
    console.log(`Import thành công ${reagentsRecords.length} thuốc thử pha sẵn.`);
  } catch (error) {
    console.error('Lỗi khi import dữ liệu thuốc thử pha sẵn:', error);
  }

  console.log('Import dữ liệu hoàn tất.');
}

// Chạy chương trình
try {
  createTables();
  importCSVData();
  console.log('Script hoàn tất thành công!');
  db.close();
} catch (error) {
  console.error('Lỗi khi chạy script:', error);
  db.close();
  process.exit(1);
}