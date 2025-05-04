import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to the SQLite database
const dbPath = './pharma_lims.sqlite';
const db = new Database(dbPath);

function cleanColumnName(name) {
  // Remove any non-alphanumeric characters (except underscores)
  return name.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
}

async function importChemicals() {
  try {
    console.log('Importing chemicals...');
    const chemicalsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'HoaChat_cleaned.csv'), 'utf8');
    const chemicalsRecords = parse(chemicalsData, {
      columns: true,
      skip_empty_lines: true
    });

    // Insert into inventory_items table
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, createdBy, details
      ) VALUES (
        @code, @name, 'chemical', 'active', @description, @quantity, @unit, 1, @details
      ) RETURNING id
    `);

    // Insert into chemicals table
    const insertChemical = db.prepare(`
      INSERT INTO chemicals (
        inventory_item_id, cas_number, molecular_formula, molecular_weight, 
        manufacturer, supplier, batch_number, received_date, expiry_date, 
        storage_condition, purity, grade, testing_standard
      ) VALUES (
        @inventoryItemId, @casNumber, @molecularFormula, @molecularWeight,
        @manufacturer, @supplier, @batchNumber, @receivedDate, @expiryDate,
        @storageCondition, @purity, @grade, @testingStandard
      )
    `);

    // Start a transaction
    const importTransaction = db.transaction(() => {
      let importedCount = 0;
      for (const record of chemicalsRecords) {
        if (!record.code || !record.name || !record.name.trim() || record.code === 'code') continue; // Skip rows without required data
        
        // Handle date formatting
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          const parts = dateStr.split('/');
          if (parts.length === 3) {
            const [day, month, year] = parts;
            return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
          return null;
        };

        try {
          // Insert into inventory_items and get the ID
          const { id: inventoryItemId } = insertInventoryItem.get({
            code: record.code,
            name: record.name,
            description: record.description || `${record.quycach || ''} - ${record.xuatxu || ''}`,
            quantity: parseFloat(record.quycach) || 0,
            unit: record.donvi || 'g',
            details: JSON.stringify(record)
          });

          // Insert into chemicals table
          insertChemical.run({
            inventoryItemId,
            casNumber: record.cas_number || null,
            molecularFormula: record.molecular_formula || null,
            molecularWeight: parseFloat(record.molecular_weight) || null,
            manufacturer: record.xuatxu || '',  // Use xuatxu as manufacturer
            supplier: record.supplier || '',
            batchNumber: record.solo || '',     // Use solo as batch number
            receivedDate: formatDate(record.ngaynhap) || null,
            expiryDate: formatDate(record.HD) || null,     // Use HD as expiry date
            storageCondition: '',
            purity: record.hamluong || '',      // Use hamluong as purity
            grade: '',
            testingStandard: ''
          });
          
          importedCount++;
        } catch (err) {
          console.error(`Error importing chemical record ${record.code}:`, err.message);
        }
      }
      return importedCount;
    });

    const importedCount = importTransaction();
    console.log(`Successfully imported ${importedCount} chemicals.`);
    return importedCount;
  } catch (error) {
    console.error('Error importing chemicals:', error);
    return 0;
  }
}

async function importReferenceStandards() {
  try {
    console.log('Importing reference standards...');
    const standardsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'ChatDoiChieu_cleaned.csv'), 'utf8');
    
    // First, manually parse the CSV to handle the specific format
    const lines = standardsData.split('\n');
    const headerRow = lines[3]; // The actual header with column names
    const dataRows = lines.slice(4); // The data rows start from line 5 (index 4)
    
    // Parse header to get column names
    const headers = headerRow.split(',');
    
    // Process each data row
    const standardsRecords = [];
    for (const row of dataRows) {
      if (!row.trim()) continue; // Skip empty rows
      
      // Split the row into columns and handle quoted values
      const columns = [];
      let currentValue = '';
      let insideQuotes = false;
      
      for (let i = 0; i < row.length; i++) {
        const char = row[i];
        
        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          columns.push(currentValue);
          currentValue = '';
        } else {
          currentValue += char;
        }
      }
      
      // Add the last value
      columns.push(currentValue);
      
      // Create a record object from the headers and columns
      const record = {};
      for (let i = 0; i < headers.length && i < columns.length; i++) {
        record[headers[i]] = columns[i];
      }
      
      standardsRecords.push(record);
    }

    console.log(`Parsed ${standardsRecords.length} reference standard records`);
    
    // Debug the first record
    if (standardsRecords.length > 0) {
      console.log('First record:', JSON.stringify(standardsRecords[0], null, 2));
    }

    // Insert into inventory_items table
    const insertInventoryItem = db.prepare(`
      INSERT INTO inventory_items (
        code, name, type, status, description, quantity, unit, createdBy, details
      ) VALUES (
        @code, @name, 'reference', 'active', @description, @quantity, @unit, 1, @details
      ) RETURNING id
    `);

    // Insert into reference_standards table
    const insertReferenceStandard = db.prepare(`
      INSERT INTO reference_standards (
        inventory_item_id, batch_number, certificate_number, purity, 
        manufacturer, received_date, expiry_date, storage_condition, testing_standard
      ) VALUES (
        @inventoryItemId, @batchNumber, @certificateNumber, @purity,
        @manufacturer, @receivedDate, @expiryDate, @storageCondition, @testingStandard
      )
    `);

    // Start a transaction
    const importTransaction = db.transaction(() => {
      let importedCount = 0;
      
      for (const record of standardsRecords) {
        const code = record['Mã CDC'];
        const name = record['Tên CDC'];
        
        if (!code || !name) {
          console.log('Skipping record with missing code or name:', code, name);
          continue;
        }
        
        // Handle date formatting
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          if (typeof dateStr === 'string' && dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
              const [day, month, year] = parts;
              // Handle 2-digit years
              const fullYear = year.length === 2 ? `20${year}` : year;
              return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
          }
          if (typeof dateStr === 'string' && dateStr.includes('(')) {
            // Handle special date format like "Hiệu lực (18/07/24)"
            const match = dateStr.match(/\((\d{2})\/(\d{2})\/(\d{2})\)/);
            if (match) {
              const [_, day, month, year] = match;
              return `20${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
          }
          return null;
        };

        try {
          // Extract quantities with proper error handling
          let quantity = 0;
          let unit = 'mg';
          
          if (record['Số lượng nhập']) {
            // Handle format like "1 lọ"
            const quantityMatch = record['Số lượng nhập'].match(/(\d+)\s*(lọ|g|mg|ml|l)/i);
            if (quantityMatch) {
              quantity = parseInt(quantityMatch[1]);
              unit = quantityMatch[2].toLowerCase();
            } else {
              quantity = parseInt(record['Số lượng nhập']) || 0;
            }
          }
          
          if (record['Khối lượng/đơn vị']) {
            unit = record['Khối lượng/đơn vị'];
          }
          
          // Extract purity with error handling
          let purity = record['Hàm lượng nguyên trạng'] || '';
          
          // Insert into inventory_items and get the ID
          const { id: inventoryItemId } = insertInventoryItem.get({
            code,
            name,
            description: `${record['Phân loại'] || 'Sơ cấp'} - ${purity || ''}`,
            quantity,
            unit,
            details: JSON.stringify(record)
          });

          // Extract expiry date
          let expiryDate = null;
          if (record['Ngày đánh giá lại/hết hạn']) {
            expiryDate = formatDate(record['Ngày đánh giá lại/hết hạn']);
          }

          // Insert into reference_standards table
          insertReferenceStandard.run({
            inventoryItemId,
            batchNumber: record['Số kiểm soát'] || '',
            certificateNumber: record['Hồ sơ'] || '',
            purity,
            manufacturer: record['Nhà sản xuất (áp dụng với CDC mua ngoài)'] || '',
            receivedDate: formatDate(record['Ngày nhập']) || null,
            expiryDate,
            storageCondition: record['Vị trí bảo quản'] || '',
            testingStandard: ''
          });
          
          importedCount++;
        } catch (err) {
          console.error(`Error importing reference standard record ${code}:`, err.message);
          if (err.stack) {
            console.error(err.stack);
          }
        }
      }
      return importedCount;
    });

    const importedCount = importTransaction();
    console.log(`Successfully imported ${importedCount} reference standards.`);
    return importedCount;
  } catch (error) {
    console.error('Error importing reference standards:', error);
    if (error.stack) {
      console.error(error.stack);
    }
    return 0;
  }
}

async function importStandardSolutions() {
  try {
    console.log('Importing standard solutions...');
    const solutionsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'DungDichPhaSan_cleaned.csv'), 'utf8');
    
    // Parse the CSV file with a specialized approach for this unique format
    const lines = solutionsData.split('\n');
    
    // Skip the first 4 rows (headers)
    const dataRows = lines.slice(4);
    
    // Define the expected column indices
    const columnIndices = {
      stt: 0,
      name: 1,
      code: 2,
      expiryPeriod: 3,
      usagePeriod: 4,
      preparedBy: 5,
      prepDate: 6,
      referenceNumber1: 7,
      verifier1: 8,
      verificationDate1: 9,
      referenceNumber2: 10,
      verificationDate2: 11,
      verifier2: 12,
      referenceNumber3: 13,
      expiryDate: 14,
      notes: 15
    };
    
    // Insert directly into standard_solutions table
    const insertSolution = db.prepare(`
      INSERT INTO standard_solutions (
        name, code, expiryPeriod, usagePeriod, preparedBy, preparedDate,
        referenceNumber1, verifier1, verificationDate1, 
        referenceNumber2, verifier2, verificationDate2,
        referenceNumber3, expiryDate, notes, createdBy
      ) VALUES (
        @name, @code, @expiryPeriod, @usagePeriod, @preparedBy, @preparedDate,
        @referenceNumber1, @verifier1, @verificationDate1,
        @referenceNumber2, @verifier2, @verificationDate2,
        @referenceNumber3, @expiryDate, @notes, 1
      )
    `);

    // Start a transaction
    const importTransaction = db.transaction(() => {
      let importedCount = 0;
      
      // Variables to maintain information about the current solution
      let currentSolution = {
        name: '',
        code: '',
        batch: 1
      };
      
      // Date formatting helper
      const formatDate = (dateStr) => {
        if (!dateStr) return null;
        if (typeof dateStr === 'string' && dateStr.includes('/')) {
          const parts = dateStr.split('/');
          if (parts.length === 3) {
            const [day, month, year] = parts;
            // Handle 2-digit years
            const fullYear = year.length === 2 ? `20${year}` : year;
            return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }
        return null;
      };
      
      // Process each row
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        if (!row.trim()) continue; // Skip empty rows
        
        // Split the row safely, handling quoted values
        const parseLine = (line) => {
          const result = [];
          let cell = '';
          let inQuote = false;
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
              inQuote = !inQuote;
            } else if (char === ',' && !inQuote) {
              result.push(cell);
              cell = '';
            } else {
              cell += char;
            }
          }
          
          result.push(cell); // Add the last cell
          return result;
        };
        
        const columns = parseLine(row);
        
        // Determine if this is a new solution or a continuation
        const stt = columns[columnIndices.stt]?.trim();
        const name = columns[columnIndices.name]?.trim();
        const code = columns[columnIndices.code]?.trim();
        
        // If this row has an STT, name and code, it's a new solution
        if (stt && name && code) {
          currentSolution = {
            name: name,
            code: code,
            batch: 1
          };
        }
        
        // Check if we have enough data to process this row
        const expiryPeriod = columns[columnIndices.expiryPeriod]?.trim() || '';
        const usagePeriod = columns[columnIndices.usagePeriod]?.trim() || '';
        const preparedBy = columns[columnIndices.preparedBy]?.trim() || '';
        const prepDate = columns[columnIndices.prepDate]?.trim() || '';
        
        // Skip if we don't have essential data for a batch
        if (!prepDate || !currentSolution.name || !currentSolution.code) {
          continue;
        }
        
        try {
          // Gather all other fields
          const referenceNumber1 = columns[columnIndices.referenceNumber1]?.trim() || '';
          const verifier1 = columns[columnIndices.verifier1]?.trim() || '';
          const verificationDate1 = columns[columnIndices.verificationDate1]?.trim() || '';
          const referenceNumber2 = columns[columnIndices.referenceNumber2]?.trim() || '';
          const verifier2 = columns[columnIndices.verifier2]?.trim() || '';
          const verificationDate2 = columns[columnIndices.verificationDate2]?.trim() || '';
          const expiryDate = columns[columnIndices.expiryDate]?.trim() || '';
          const notes = columns[columnIndices.notes]?.trim() || '';
          
          // Create a batch-specific code
          const batchCode = `${currentSolution.code}-${currentSolution.batch.toString().padStart(2, '0')}`;
          
          // Insert into database
          insertSolution.run({
            name: currentSolution.name,
            code: batchCode,
            expiryPeriod,
            usagePeriod,
            preparedBy,
            preparedDate: formatDate(prepDate),
            referenceNumber1,
            verifier1,
            verificationDate1: formatDate(verificationDate1),
            referenceNumber2,
            verifier2,
            verificationDate2: formatDate(verificationDate2),
            referenceNumber3: '',
            expiryDate: formatDate(expiryDate),
            notes
          });
          
          importedCount++;
          currentSolution.batch++; // Increment batch number for the next one
        } catch (err) {
          console.error(`Error importing standard solution record:`, err.message);
          if (err.stack) {
            console.error(err.stack);
          }
        }
      }
      return importedCount;
    });

    const importedCount = importTransaction();
    console.log(`Successfully imported ${importedCount} standard solutions.`);
    return importedCount;
  } catch (error) {
    console.error('Error importing standard solutions:', error);
    if (error.stack) {
      console.error(error.stack);
    }
    return 0;
  }
}

async function importPreparedReagents() {
  try {
    console.log('Importing prepared reagents...');
    const reagentsData = fs.readFileSync(path.join(__dirname, 'attached_assets', 'Thuocthuphasan.csv'), 'utf8');
    const reagentsRecords = parse(reagentsData, {
      columns: true,
      skip_empty_lines: true
    });

    // Insert directly into prepared_reagents table
    const insertReagent = db.prepare(`
      INSERT INTO prepared_reagents (
        stt, name, code, expiryMDA, expiryCode, maker, prepDate,
        controlNumber1, tester1, testDate1, 
        controlNumber2, tester2, testDate2, 
        controlNumber3, tester3, testDate3, 
        controlNumber4, tester4, testDate4, 
        controlNumber5, tester5, testDate5, 
        expiryDate, notes, createdBy
      ) VALUES (
        @stt, @name, @code, @expiryMDA, @expiryCode, @maker, @prepDate,
        @controlNumber1, @tester1, @testDate1,
        @controlNumber2, @tester2, @testDate2,
        @controlNumber3, @tester3, @testDate3,
        @controlNumber4, @tester4, @testDate4,
        @controlNumber5, @tester5, @testDate5,
        @expiryDate, @notes, 1
      )
    `);

    // Start a transaction
    const importTransaction = db.transaction(() => {
      let importedCount = 0;
      for (const record of reagentsRecords) {
        if (!record.name || !record.code) continue;
        
        // Function to format dates
        const formatDate = (dateStr) => {
          if (!dateStr) return null;
          if (dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
              const [day, month, year] = parts;
              return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
          }
          return dateStr;
        };
        
        try {
          insertReagent.run({
            stt: record.stt || '',
            name: record.name,
            code: record.code,
            expiryMDA: record.expiryMDA || '',
            expiryCode: record.expiryCode || '',
            maker: record.maker || '',
            prepDate: formatDate(record.prepDate) || null,
            controlNumber1: record.controlNumber1 || '',
            tester1: record.tester1 || '',
            testDate1: formatDate(record.testDate1) || null,
            controlNumber2: record.controlNumber2 || '',
            tester2: record.tester2 || '',
            testDate2: formatDate(record.testDate2) || null,
            controlNumber3: record.controlNumber3 || '',
            tester3: record.tester3 || '',
            testDate3: formatDate(record.testDate3) || null,
            controlNumber4: record.controlNumber4 || '',
            tester4: record.tester4 || '',
            testDate4: formatDate(record.testDate4) || null,
            controlNumber5: record.controlNumber5 || '',
            tester5: record.tester5 || '',
            testDate5: formatDate(record.testDate5) || null,
            expiryDate: formatDate(record.ExpireDate) || null,
            notes: record.notes || ''
          });
          
          importedCount++;
        } catch (err) {
          console.error(`Error importing prepared reagent record ${record.code}:`, err.message);
        }
      }
      return importedCount;
    });

    const importedCount = importTransaction();
    console.log(`Successfully imported ${importedCount} prepared reagents.`);
    return importedCount;
  } catch (error) {
    console.error('Error importing prepared reagents:', error);
    return 0;
  }
}

// Helper function to truncate tables before importing
async function truncateTables() {
  console.log('Truncating tables before import...');
  
  // First check if tables exist
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name);
  
  // Transaction for deleting from child tables first (to maintain referential integrity)
  const truncateTransaction = db.transaction(() => {
    // Delete equipment logs if the table exists
    if (tables.includes('equipment_logs')) {
      db.prepare('DELETE FROM equipment_logs').run();
    }
    
    // Delete reference standard logs if the table exists
    if (tables.includes('reference_standard_logs')) {
      db.prepare('DELETE FROM reference_standard_logs').run();
    }
    
    // Delete the child tables
    if (tables.includes('reference_standards')) {
      db.prepare('DELETE FROM reference_standards').run();
    }
    
    if (tables.includes('standard_solutions')) {
      db.prepare('DELETE FROM standard_solutions').run();
    }
    
    if (tables.includes('prepared_reagents')) {
      db.prepare('DELETE FROM prepared_reagents').run();
    }
    
    if (tables.includes('chemicals')) {
      db.prepare('DELETE FROM chemicals').run();
    }
    
    if (tables.includes('equipment')) {
      db.prepare('DELETE FROM equipment').run();
    }
    
    // Now delete inventory items related to the types we're reimporting
    if (tables.includes('inventory_items')) {
      db.prepare("DELETE FROM inventory_items WHERE type IN ('reference', 'chemical', 'equipment', 'solution', 'reagent')").run();
    }
  });
  
  truncateTransaction();
  console.log('Tables truncated successfully!');
}

// Run the imports
async function main() {
  try {
    // First truncate the tables to avoid unique constraint violations
    await truncateTables();
    
    const chemicalsCount = await importChemicals();
    const standardsCount = await importReferenceStandards();
    const solutionsCount = await importStandardSolutions();
    const reagentsCount = await importPreparedReagents();
    
    console.log('----------------------------------');
    console.log('Import Summary:');
    console.log(`Chemicals: ${chemicalsCount}`);
    console.log(`Reference Standards: ${standardsCount}`);
    console.log(`Standard Solutions: ${solutionsCount}`);
    console.log(`Prepared Reagents: ${reagentsCount}`);
    console.log('----------------------------------');
    console.log('All inventory data imported successfully!');
  } catch (error) {
    console.error('Error during import:', error);
  } finally {
    db.close();
  }
}

main();