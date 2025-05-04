// Script to import inventory data without deleting the database
import sqlite3 from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';

// Get current directory path in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to the root directory for database
const dataDir = __dirname;

// Path to database
const dbPath = path.join(dataDir, 'pharma_lims.sqlite');

// Connect to database
const db = sqlite3(dbPath);

// Enable WAL journal mode
db.pragma('journal_mode = WAL');

function truncateTables() {
  console.log('Truncating inventory tables before import...');
  db.exec(`
    DELETE FROM chemicals;
    DELETE FROM equipment;
    DELETE FROM reference_standards;
    DELETE FROM standard_solutions;
    DELETE FROM prepared_reagents;
    DELETE FROM inventory_items;
  `);
  console.log('Tables truncated successfully.');
}

function importCSVData() {
  console.log('Starting data import from CSV files...');

  // Import Chemicals
  try {
    console.log('Reading HoaChat_cleaned.csv...');
    const chemicalsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'HoaChat_cleaned.csv'), 'utf8');
    
    console.log('Parsing chemical data...');
    
    // Clean up and normalize the column headers by removing quotes and trimming spaces
    // This helps resolve issues with column headers in the CSV file
    const preprocessData = (data) => {
      // Replace first line with normalized headers
      const lines = data.split('\n');
      if (lines.length > 0) {
        // Get first line with headers
        let header = lines[0];
        // Remove quotes and trim spaces
        header = header.replace(/'|"/g, '').trim();
        // Replace spaces in column names
        header = header.replace(/\s+/g, '_');
        // Ensure there are no trailing commas
        header = header.replace(/,+$/g, '');
        
        // Replace first line with normalized header
        lines[0] = header;
        return lines.join('\n');
      }
      return data;
    };
    
    const normalizedData = preprocessData(chemicalsData);
    console.log('Normalized CSV data, first line:', normalizedData.split('\n')[0]);
    
    const chemicalsRecords = parse(normalizedData, {
      columns: true,
      skip_empty_lines: true,
      skip_lines_with_empty_values: true,
      // Quan trọng: thêm tùy chọn này để xử lý trường hợp số lượng cột không đều
      relax_column_count: true,
      // Tự động chuẩn hóa tên cột, loại bỏ dấu cách và các ký tự đặc biệt
      relax_column_count_less: true,
      relax_column_count_more: true
    });
    
    console.log(`Read ${chemicalsRecords.length} chemical records from CSV`);
    if (chemicalsRecords.length > 0) {
      console.log('First record sample:', JSON.stringify(chemicalsRecords[0]));
    }

    // Prepare statements for database operations
    const insertChemical = db.prepare(`
      INSERT INTO chemicals (
        code, name, cas_number, batch_number, entry_date, 
        expiry_date, storage_condition, purity, origin, 
        status, note, created_by
      ) VALUES (
        @code, @name, @casNumber, @batchNumber, @entryDate,
        @expiryDate, @storage, @purity, @origin,
        'active', @note, 1
      )
    `);
    
    // Also insert into inventory_items table
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'chemical', 'active', @description, @quantity, @unit, 1, @details
      )
    `);
    
    // New statement to insert into chemical_bottles
    const insertChemicalBottle = db.prepare(`
      INSERT INTO chemical_bottles (
        chemical_id, bottle_number, batch_number, entry_date, expiry_date,
        open_date, opener, delivery_person, receiver, note, status, created_by
      ) VALUES (
        @chemicalId, @bottleNumber, @batchNumber, @entryDate, @expiryDate,
        @openDate, @opener, @deliveryPerson, @receiver, @note, @status, 1
      )
    `);
    
    // Get the chemical ID by code
    const getChemicalIdByCode = db.prepare(`
      SELECT id FROM chemicals WHERE code = ?
    `);

    // Helper function to convert date format
    const formatDate = (dateStr) => {
      if (!dateStr) return null;
      const parts = dateStr.split('/');
      if (parts.length !== 3) return null;
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    };

    // Group records by chemical code to create one chemical entry per unique code
    const chemicalsByCode = {};
    let skippedRecords = 0;
    
    console.log('Grouping chemical records by code...');
    
    for (const record of chemicalsRecords) {
      // Debug to check record structure
      if (chemicalsRecords.length > 0 && chemicalsRecords.indexOf(record) === 0) {
        console.log('Processing first record:', record);
        
        // Log all keys and values to troubleshoot
        console.log('All record keys:');
        for (const key in record) {
          console.log(`- ${key}: ${typeof record[key]} = ${record[key]}`);
        }
      }
      
      // Get the name value from the record (handle special keys)
      const getName = (rec) => {
        if (rec.name !== undefined) return rec.name;
        // Try to find a key that might be name with quotes or special chars
        for (const key in rec) {
          if (key === "'name'" || key === '"name"' || key.includes('name')) {
            return rec[key];
          }
        }
        return null;
      };
      
      const name = getName(record);
      
      // Skip if there's no code or name
      if (!record.code || !name) {
        skippedRecords++;
        continue;
      }
      
      const code = record.code;
      if (!chemicalsByCode[code]) {
        chemicalsByCode[code] = {
          code: code,
          name: name,
          casNumber: null, // No CAS number in the provided CSV
          origin: record.xuatxu || null,
          bottles: []
        };
      }
      
      // Add this record as a bottle to the chemical
      chemicalsByCode[code].bottles.push(record);
    }
    
    const uniqueChemicals = Object.keys(chemicalsByCode).length;
    console.log(`Grouped into ${uniqueChemicals} unique chemicals (skipped ${skippedRecords} records)`);
    
    if (uniqueChemicals === 0) {
      console.error('No valid chemicals found to import!');
      return;
    }

    const importChemicals = db.transaction(() => {
      // Process each unique chemical
      for (const code in chemicalsByCode) {
        const chemical = chemicalsByCode[code];
        const firstBottle = chemical.bottles[0]; // Use the first bottle for main chemical data
        
        // Insert the main chemical record
        insertChemical.run({
          code: chemical.code,
          name: chemical.name,
          casNumber: chemical.casNumber,
          batchNumber: firstBottle.solo || null,
          entryDate: formatDate(firstBottle.ngaynhap),
          expiryDate: formatDate(firstBottle.HD),
          storage: null, // No storage condition in the CSV
          purity: firstBottle.hamluong ? parseFloat(firstBottle.hamluong) : null,
          origin: chemical.origin,
          note: firstBottle.note || null
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: chemical.code,
          name: chemical.name,
          description: `${chemical.origin || ''}`,
          quantity: firstBottle.quycach ? parseFloat(firstBottle.quycach) : 0,
          unit: 'g', // Default unit
          details: JSON.stringify(firstBottle)
        });
        
        // Get the ID of the inserted chemical
        const chemicalRow = getChemicalIdByCode.get(chemical.code);
        if (!chemicalRow) {
          console.error(`Failed to retrieve ID for chemical ${chemical.code}`);
          continue;
        }
        
        const chemicalId = chemicalRow.id;
        
        // Insert each bottle for this chemical
        for (const bottle of chemical.bottles) {
          // Get bottle number from the chaiso column
          const bottleNumber = bottle.chaiso || null;
          if (!bottleNumber) continue; // Skip bottles without a number
          
          // Get bottle status
          let status = 'active';
          if (bottle.state === 'Quá hạn') {
            status = 'expired';
          }
          
          // Insert the bottle
          insertChemicalBottle.run({
            chemicalId: chemicalId,
            bottleNumber: bottleNumber,
            batchNumber: bottle.solo || null,
            entryDate: formatDate(bottle.ngaynhap),
            expiryDate: formatDate(bottle.HD),
            openDate: formatDate(bottle.ngaymo),
            opener: bottle.nguoimo || null,
            deliveryPerson: bottle.delivery_man || null,
            receiver: bottle.receiver || null,
            note: bottle.note || null,
            status: status
          });
        }
      }
    });

    importChemicals();
    
    // Count the number of bottles
    const bottleCount = db.prepare('SELECT COUNT(*) as count FROM chemical_bottles').get();
    console.log(`Imported ${Object.keys(chemicalsByCode).length} chemicals with ${bottleCount.count} bottles successfully.`);
  } catch (error) {
    console.error('Error importing chemicals data:', error);
  }

  // Import Equipment
  try {
    const equipmentData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'ThietBi_cleaned.csv'), 'utf8');
    const equipmentRecords = parse(equipmentData, {
      columns: true,
      skip_empty_lines: true
    });

    const insertEquipment = db.prepare(`
      INSERT INTO equipment (
        code, name, calibration_frequency, pressure_calib_frequency, 
        safety_check_frequency, maintenance_frequency, qualification_frequency,
        responsible_person, calibration_date, pressure_calib_date, 
        safety_check_date, maintenance_date, qualification_date, 
        note, status, created_by
      ) VALUES (
        @code, @name, @calibration_frequency, @pressure_calib_frequency, 
        @safety_check_frequency, @maintenance_frequency, @qualification_frequency,
        @responsible_person, @calibration_date, @pressure_calib_date, 
        @safety_check_date, @maintenance_date, @qualification_date,
        @note, 'active', 1
      )
    `);
    
    // Also insert into inventory_items table
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'equipment', 'active', @description, 1, 'unit', 1, @details
      )
    `);

    const importEquipment = db.transaction(() => {
      for (const record of equipmentRecords) {
        // Skip rows without essential data
        if (!record['Mã thiết bị'] || !record['Tên thiết bị']) continue;
        
        // Convert date format from dd/mm/yyyy to yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        // Insert into equipment table
        insertEquipment.run({
          code: record['Mã thiết bị'],
          name: record['Tên thiết bị'],
          calibration_frequency: record['Tần suất hiệu chuẩn'] || '12 tháng',
          pressure_calib_frequency: record['Tần suất hiệu chuẩn áp suất'] || '12 tháng',
          safety_check_frequency: record['Tần suất kiểm tra an toàn'] || '12 tháng',
          maintenance_frequency: record['Tần suất bảo trì'] || '12 tháng',
          qualification_frequency: record['Tần suất thẩm định'] || '12 tháng',
          responsible_person: record['Người phụ trách'] || null,
          calibration_date: formatDate(record['Ngày hiệu chuẩn gần nhất']),
          pressure_calib_date: formatDate(record['Ngày hiệu chuẩn áp suất']),
          safety_check_date: formatDate(record['Ngày kiểm tra an toàn']),
          maintenance_date: formatDate(record['Ngày bảo trì gần nhất']),
          qualification_date: formatDate(record['Ngày thẩm định']),
          note: record['Ghi chú'] || null
        });
        
        // Also insert into inventory_items table
        insertInventoryItem.run({
          code: record['Mã thiết bị'],
          name: record['Tên thiết bị'],
          description: `${record['Model'] || ''} - ${record['Nhà sản xuất'] || ''}`,
          details: JSON.stringify(record)
        });
      }
    });

    importEquipment();
    console.log(`Imported ${equipmentRecords.length} equipment items successfully.`);
  } catch (error) {
    console.error('Error importing equipment data:', error);
  }

  // Import Reference Standards
  try {
    const standardsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'ChatDoiChieu_cleaned.csv'), 'utf8');
    const standardsRecords = parse(standardsData, {
      columns: true,
      skip_empty_lines: true,
      from_line: 5 // Skip header rows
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

    const importStandards = db.transaction(() => {
      for (const record of standardsRecords) {
        // Skip rows without essential data
        if (!record['Mã CDC'] || !record['Tên CDC']) continue;
        
        // Convert date format from dd/mm/yy to yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          
          // Handle "Hiệu lực (18/07/24)" format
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
          // Handle 2-digit years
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
    console.log(`Imported ${standardsRecords.length} reference standards successfully.`);
  } catch (error) {
    console.error('Error importing reference standards data:', error);
  }

  // Import Standard Solutions
  try {
    const solutionsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'DungDichPhaSan_cleaned.csv'), 'utf8');
    
    console.log("=== Importing standard solutions ===");
    
    // Read the CSV file line by line instead of using the parser directly
    const lines = solutionsData.split('\n').slice(4); // Skip header rows
    
    // Initialize variables to store the current solution's information
    let currentSolutionId = null;
    let currentSolutionName = null;
    let currentSolutionCode = null;
    
    // Create a custom data structure for the solutions
    const solutions = [];
    
    // Process each line to identify and group solutions
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const columns = line.split(',');
      
      // Check if this is a new solution entry (has an ID number in column 0)
      if (columns[0].trim() && !isNaN(parseInt(columns[0]))) {
        currentSolutionId = parseInt(columns[0]);
        // Extract the solution name and code, handling quotes if present
        currentSolutionName = columns[1].replace(/^"|"$/g, '').trim();
        currentSolutionCode = columns[2].trim();
        
        if (currentSolutionName && currentSolutionCode) {
          // This is a new solution, add it to our collection
          solutions.push({
            id: currentSolutionId,
            name: currentSolutionName,
            code: currentSolutionCode,
            expiryPeriod: columns[3] ? parseInt(columns[3]) : null,
            usagePeriod: columns[4] ? parseInt(columns[4]) : null,
            batches: [{
              preparedBy: columns[5] ? columns[5].trim() : null,
              preparedDate: columns[6] ? columns[6].trim() : null,
              referenceNumber1: columns[7] ? columns[7].trim() : null,
              verifier1: columns[8] ? columns[8].trim() : null,
              verificationDate1: columns[9] ? columns[9].trim() : null,
              referenceNumber2: columns[10] ? columns[10].trim() : null,
              verifier2: columns[11] ? columns[11].trim() : null,
              verificationDate2: columns[12] ? columns[12].trim() : null,
              referenceNumber3: columns[13] ? columns[13].trim() : null,
              expiryDate: columns[14] ? columns[14].trim() : null,
              notes: columns[15] ? columns[15].trim() : null
            }]
          });
          
          // Debug output for first few solutions
          if (solutions.length <= 3) {
            console.log(`Added solution #${currentSolutionId}: ${currentSolutionName} (${currentSolutionCode})`);
          }
        }
      } 
      // If this is a continuation line for the current solution (batch info)
      else if (currentSolutionId !== null && currentSolutionName && currentSolutionCode) {
        // Find the current solution in our collection
        const currentSolution = solutions.find(s => s.id === currentSolutionId);
        
        if (currentSolution && columns.length >= 15) {
          // Add another batch entry for this solution
          currentSolution.batches.push({
            preparedBy: columns[5] ? columns[5].trim() : null,
            preparedDate: columns[6] ? columns[6].trim() : null,
            referenceNumber1: columns[7] ? columns[7].trim() : null,
            verifier1: columns[8] ? columns[8].trim() : null,
            verificationDate1: columns[9] ? columns[9].trim() : null,
            referenceNumber2: columns[10] ? columns[10].trim() : null,
            verifier2: columns[11] ? columns[11].trim() : null,
            verificationDate2: columns[12] ? columns[12].trim() : null,
            referenceNumber3: columns[13] ? columns[13].trim() : null,
            expiryDate: columns[14] ? columns[14].trim() : null,
            notes: columns[15] ? columns[15].trim() : null
          });
          
          // Debug output for first solution's batches
          if (currentSolutionId === 1 && currentSolution.batches.length <= 3) {
            console.log(`Added batch #${currentSolution.batches.length} for solution ${currentSolutionName}`);
          }
        }
      }
    }
    
    console.log(`Processed ${solutions.length} unique solutions with multiple batches`);
    
    // Convert date format from dd/mm/yyyy to yyyy-mm-dd
    const formatDate = (dateStr) => {
      if (!dateStr) return null;
      const parts = dateStr.split('/');
      if (parts.length !== 3) return null;
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    };
    
    // Prepare SQL statements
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
    
    // Import the solutions and their batches
    const importSolutions = db.transaction(() => {
      let totalBatchesImported = 0;
      
      // For each solution, import multiple batches
      for (const solution of solutions) {
        // For each batch, create a new database entry
        for (const batch of solution.batches) {
          insertSolution.run({
            name: solution.name,
            code: solution.code,
            expiryPeriod: solution.expiryPeriod,
            usagePeriod: solution.usagePeriod,
            preparedBy: batch.preparedBy,
            preparedDate: formatDate(batch.preparedDate),
            referenceNumber1: batch.referenceNumber1,
            verifier1: batch.verifier1,
            verificationDate1: formatDate(batch.verificationDate1),
            referenceNumber2: batch.referenceNumber2,
            verifier2: batch.verifier2,
            verificationDate2: formatDate(batch.verificationDate2),
            referenceNumber3: batch.referenceNumber3,
            expiryDate: formatDate(batch.expiryDate),
            notes: batch.notes
          });
          
          // Also create an inventory item entry for this batch
          insertInventoryItem.run({
            code: `${solution.code}-${totalBatchesImported + 1}`, // Creating unique code for each batch
            name: `${solution.name} (Batch ${totalBatchesImported + 1})`,
            description: `Người pha: ${batch.preparedBy || ''}, Ngày pha: ${batch.preparedDate || ''}, Hạn dùng: ${batch.expiryDate || ''}`,
            details: JSON.stringify({...solution, batch})
          });
          
          totalBatchesImported++;
        }
      }
      
      console.log(`Imported ${totalBatchesImported} total solution batches from ${solutions.length} unique solutions`);
    });
    
    importSolutions();
    console.log(`Successfully imported solutions using the new batch-aware approach.`);
  } catch (error) {
    console.error('Error importing standard solutions data:', error);
  }

  // Import Prepared Reagents
  try {
    const reagentsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'Thuocthuphasan.csv'), 'utf8');
    const reagentsRecords = parse(reagentsData, {
      columns: true,
      skip_empty_lines: true
    });

    const insertReagentStmt = db.prepare(`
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
    const insertReagentInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, created_by, details
      ) VALUES (
        @code, @name, 'reagent', 'active', @description, 1, 'unit', 1, @details
      )
    `);

    const importReagents = db.transaction(() => {
      for (const record of reagentsRecords) {
        // Skip rows without essential data
        if (!record.name || !record.code) continue;
        
        // Convert date format from dd/mm/yyyy to yyyy-mm-dd
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length !== 3) return null;
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        // Insert into prepared_reagents table
        insertReagentStmt.run({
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
        insertReagentInventoryItem.run({
          code: record.code,
          name: record.name,
          description: `Người pha: ${record.maker || ''}, Hạn dùng: ${formatDate(record.ExpireDate) || ''}`,
          details: JSON.stringify(record)
        });
      }
    });

    importReagents();
    console.log(`Imported ${reagentsRecords.length} prepared reagents successfully.`);
  } catch (error) {
    console.error('Error importing prepared reagents data:', error);
  }

  console.log('Data import completed.');
}

// Execute the import process
try {
  truncateTables();
  importCSVData();
  console.log('Script completed successfully!');
  db.close();
} catch (error) {
  console.error('Error running script:', error);
  db.close();
  process.exit(1);
}