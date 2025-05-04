import { pgTable, text, serial, integer, boolean, jsonb, timestamp, date, real, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// User Management Module
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull(),
  fullName: text("fullname").notNull(),
  role: text("role").notNull().default("user"), // 'admin' or 'user'
  team: text("team").notNull(), // 'research' or 'testing'
  position: text("position").notNull(), // 'manager', 'supervisor', 'team_leader', 'member'
  avatarUrl: text("avatarurl"),
  isActive: boolean("isactive").notNull().default(true),
  createdAt: timestamp("createdat").notNull().defaultNow(),
  lastLogin: timestamp("lastlogin")
});

// Extended User type that includes the virtual isadmin field
export type User = typeof users.$inferSelect & {
  isadmin?: boolean;
};

export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  code: text("code").notNull().unique()
});

export const positionPermissions = pgTable("position_permissions", {
  id: serial("id").primaryKey(),
  team: text("team").notNull(), // 'research' or 'testing'
  position: text("position").notNull(), // 'manager', 'supervisor', 'team_leader', 'member'
  permissionId: integer("permission_id").notNull(),
  createdAt: timestamp("createdat").notNull().defaultNow()
});

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userId: integer("userid").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  details: jsonb("details"),
  createdAt: timestamp("createdat").notNull().defaultNow()
});

// Product Module
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  sequence: integer("sequence"),
  registrationNumber: text("registrationnumber"),
  dosageForm: text("dosageform"),
  categoryId: integer("categoryid"),
  description: text("description"), 
  attributes: jsonb("attributes"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("createdat").notNull().defaultNow(),
  createdBy: integer("createdby").notNull(),
  researcherId: integer("researcher_id"), // Người nghiên cứu phụ trách
  qualityManagerId: integer("quality_manager_id") // Người KNV phụ trách
});

// This definition is removed as it conflicts with the more complete definition below

export const productCategories = pgTable("product_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  parentId: integer("parent_id"),
  isActive: boolean("is_active").notNull().default(true)
});

export const formulations = pgTable("formulations", {
  id: serial("id").primaryKey(),
  productId: integer("productid").notNull(),
  version: text("version").notNull(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  effectiveDate: date("effectivedate"),
  expiryDate: date("expirydate"),
  status: text("status").notNull().default("draft"),
  description: text("description"),
  createdBy: integer("createdby").notNull(),
  createdAt: timestamp("createdat").notNull().defaultNow()
});

export const formulationIngredients = pgTable("formulation_ingredients", {
  id: serial("id").primaryKey(),
  formulationId: integer("formulationid").notNull(),
  type: text("type").notNull(),
  itemId: integer("itemid").notNull(), 
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
  function: text("function")
});

export const excipients = pgTable("excipients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
});

export const activeIngredients = pgTable("active_ingredients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  manufacturer: text("manufacturer").notNull(),
  testingStandard: text("testing_standard").notNull(),
  code: text("code").notNull().unique(),
  createdAt: timestamp("createdat").notNull().defaultNow(),
  updatedAt: timestamp("updatedat"),
  // Thêm các trường mới
  casNumber: text("casnumber"),
  molecularFormula: text("molecularformula"),
  molecularWeight: real("molecularweight"),
  standardId: integer("standardid"),
  description: text("description"),
  properties: jsonb("properties"),
  // Phân loại hoạt chất
  type: text("type").default("chemical"), // "chemical" hoặc "herbal"
  latinName: text("latin_name") // Tên Latin cho đông dược
});

export const productActiveIngredients = pgTable("product_active_ingredients", {
  id: serial("id").primaryKey(),
  productId: integer("productid").notNull(),
  activeIngredientId: integer("activeingredientid").notNull(),
  quantity: real("quantity"),
  unit: text("unit")
});

export const productionBatches = pgTable("production_batches", {
  id: serial("id").primaryKey(),
  batchNumber: text("batch_number").notNull().unique(),
  formulationId: integer("formulation_id").notNull(),
  batchType: text("batch_type").notNull().default("production"), // 'production', 'stability', 'research', 'pilot'
  productionDate: date("production_date").notNull().defaultNow(),
  expiryDate: date("expiry_date"),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
  status: text("status").notNull().default("pending"),
  manufacturingSite: text("manufacturing_site"),
  notes: text("notes"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const stabilityStudies = pgTable("stability_studies", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").notNull(),
  studyCode: text("study_code").notNull().unique(),
  studyType: text("study_type").notNull(), // 'accelerated', 'intermediate', 'long_term'
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  storageConditions: text("storage_conditions").notNull(), // '30C/65%RH', '40C/75%RH', etc.
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const stabilityTimepoints = pgTable("stability_timepoints", {
  id: serial("id").primaryKey(),
  studyId: integer("study_id").notNull(),
  month: integer("month").notNull(), // 1, 2, 3, 6, 9, 12, 18, 24, 36, etc.
  dueDate: date("due_date").notNull(),
  isPulled: boolean("is_pulled").default(false),
  pulledDate: date("pulled_date"),
  pulledBy: integer("pulled_by"),
  status: text("status").notNull().default("scheduled"), // 'scheduled', 'in_progress', 'completed', 'missed'
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// Standards Module
export const standards = pgTable("standards", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  version: text("version").notNull(),
  productId: integer("product_id"),
  formulationId: integer("formulation_id"),
  effectiveDate: date("effective_date"),
  expiryDate: date("expiry_date"),
  description: text("description"),
  details: text("details"),
  requirements: text("requirements"),
  status: text("status").notNull().default("draft"), // 'draft', 'review', 'approved', 'obsolete'
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  approvedBy: integer("approved_by"),
  approvedAt: timestamp("approved_at")
});

export const standardVersions = pgTable("standard_versions", {
  id: serial("id").primaryKey(),
  originalStandardId: integer("original_standard_id").notNull(),
  newStandardId: integer("new_standard_id").notNull(),
  changeReason: text("change_reason").notNull(),
  changeSummary: jsonb("change_summary"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const testMethods = pgTable("test_methods", {
  id: serial("id").primaryKey(),
  standardId: integer("standardid").notNull(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  procedure: text("procedure"),
  acceptanceCriteria: text("acceptance_criteria"),
  category: text("category"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const testMethodMaterials = pgTable("test_method_materials", {
  id: serial("id").primaryKey(),
  testMethodId: integer("test_method_id").notNull(),
  materialType: text("material_type").notNull(),
  materialId: integer("material_id").notNull(),
  quantity: real("quantity"),
  unit: text("unit"),
  usageNotes: text("usage_notes"),
  preparation: text("preparation")
});

// Inventory Management Module
export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'chemical', 'equipment', 'standard'
  status: text("status").notNull().default("active"),
  description: text("description"),
  location: text("location"),
  quantity: real("quantity"),
  unit: text("unit"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull(),
  lastUpdated: timestamp("last_updated"),
  details: jsonb("details") // Lưu trữ thông tin chi tiết dạng JSON
});

// Pharmaceutical Materials Module
export const pharmaceuticalMaterials = pgTable("pharmaceutical_materials", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  casNumber: text("cas_number"),
  materialType: text("material_type").notNull(), // 'active_ingredient', 'excipient', 'intermediate'
  manufacturer: text("manufacturer"),
  batchNumber: text("batch_number"),
  receiveDate: date("receive_date"),
  manufacturingDate: date("manufacturing_date"),
  expiryDate: date("expiry_date"),
  origin: text("origin"), // country of origin
  supplier: text("supplier"),
  quantity: real("quantity"),
  unit: text("unit"),
  storageCondition: text("storage_condition"),
  testingStandard: text("testing_standard"),
  status: text("status").notNull().default("active"),
  note: text("note"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at"),
  // Thêm các trường mới
  molecularFormula: text("molecular_formula"),
  molecularWeight: real("molecular_weight"),
  description: text("description"),
  contentPercentage: real("content_percentage"), // Hàm lượng nguyên trạng
  location: text("location"), // Vị trí bảo quản
  properties: jsonb("properties")
});

export const specificationItems = pgTable("specification_items", {
  id: serial("id").primaryKey(),
  testMethodId: integer("test_method_id").notNull(),
  parameter: text("parameter").notNull(),
  acceptanceCriteria: text("acceptance_criteria").notNull(),
  reportingUnit: text("reporting_unit"),
  methodReference: text("method_reference")
});

// HÓA CHẤT (HoaChat_cleaned.csv)
export const chemicals = pgTable("chemicals", {
  id: serial("id").primaryKey(),
  stt: text("stt"),                     // STT
  name: text("name").notNull(),         // Tên hóa chất
  code: text("code").notNull(),         // Mã hóa chất (Masp)
  
  // Thông tin nhập hàng
  entryDate: date("entry_date"),         // Ngày nhập (ngaynhap)
  specification: text("specification"),  // Quy cách (quycach)
  origin: text("origin"),                // Xuất xứ
  batchNumber: text("batch_number"),     // Số lô (solo)
  concentration: text("concentration"),  // Hàm lượng
  expiryDate: date("expiry_date"),       // Hạn dùng (HD)
  deliveryPerson: text("delivery_person"), // Người giao (delivery_man)
  receiver: text("receiver"),            // Người nhận (receiver)
  
  // Thông tin sử dụng
  bottleNumber: text("bottle_number"),   // Lọ số (chai số - chaiso)
  openDate: date("open_date"),           // Ngày mở (ngaymo)
  opener: text("opener"),                // Người mở (nguoimo)
  
  // Thông tin khác
  note: text("note"),                    // Ghi chú
  subCode: text("sub_code"),             // Mã phụ (Sub)
  totalInMonth: text("total_in_month"),  // Tổng trong tháng (totalinmonth)
  inventory: text("inventory"),          // Tồn kho (inventory)
  storageCondition: text("storage_condition"), // Điều kiện bảo quản
  casNumber: text("cas_number"),         // Số CAS
  purity: real("purity"),                // Độ tinh khiết
  
  // Thông tin hệ thống
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// CHẤT ĐỐI CHIẾU (ChatDoiChieu_cleaned.csv)
export const referenceStandards = pgTable("reference_standards", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),          // Tên chất đối chiếu
  code: text("code").notNull(),          // Mã chất đối chiếu
  type: text("type").notNull(),          // Loại chất đối chiếu
  purity: text("purity"),                // Độ tinh khiết
  lotNumber: text("lot_number"),         // Số lô
  receivedDate: date("received_date"),   // Ngày nhận
  issueDate: date("issue_date"),         // Ngày phát hành
  expMonths: integer("exp_months"),      // Hạn dùng (tháng)
  expiration: text("expiration"),        // Hạn sử dụng
  expiryDate: date("expiry_date"),       // Ngày hết hạn
  manufacturer: text("manufacturer"),    // Nhà sản xuất
  supplier: text("supplier"),            // Nhà cung cấp
  originCountry: text("origin_country"), // Xuất xứ
  certificateUrl: text("certificate_url"),  // URL chứng chỉ
  documentNumber: text("document_number"),  // Số CĐC
  quantity: real("quantity"),            // Số lượng
  unit: text("unit"),                    // Đơn vị
  standardType: text("standard_type"),   // Loại tiêu chuẩn
  contentLevel: text("content_level"),   // Hàm lượng
  openDate: date("open_date"),           // Ngày mở nắp
  location: text("location"),            // Vị trí lưu
  note: text("note"),                    // Ghi chú
  status: text("status").notNull().default("active"),
  storageCondition: text("storage_condition"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// SỐ THEO DÕI SỬ DỤNG CHẤT ĐỐI CHIẾU (ChatDoiChieu_cleaned.csv)
export const referenceStandardLogs = pgTable("reference_standard_logs", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),          // Mã chất đối chiếu
  name: text("name").notNull(),          // Tên chất đối chiếu
  
  // Thông tin chung
  classification: text("classification"), // Phân loại (sơ cấp, thứ cấp)
  manufacturer: text("manufacturer"),     // Nhà sản xuất
  controlNumber: text("control_number"),  // Số kiểm soát
  expDate: date("exp_date"),             // Ngày đánh giá lại/hết hạn
  originalContent: text("original_content"), // Hàm lượng nguyên trạng
  
  // Trạng thái và vị trí lưu trữ
  status: text("status").notNull().default("active"), // Tình trạng
  storageLocation: text("storage_location"), // Vị trí bảo quản
  
  // Tài liệu và kiểm tra
  referenceDocument: text("reference_document"), // Hồ sơ (COA)
  receiveDate: date("receive_date"),     // Ngày nhập
  visualInspection: text("visual_inspection"), // Kết quả kiểm tra cảm quan
  
  // Thông tin số lượng
  quantity: real("quantity"),            // Số lượng nhập
  packageSize: text("package_size"),     // Khối lượng/đơn vị
  currentAmount: text("current_amount"), // Số lượng hiện tại
  
  // Thông tin kiểm kê
  inventoryDate: date("inventory_date"), // Ngày kiểm kê
  inventoryBy: text("inventory_by"),     // Người kiểm kê
  
  // Thông tin khác
  note: text("note"),                    // Ghi chú
  containerNumber: text("container_number"), // Lọ số
  subCode: text("sub_code"),            // SUB code
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// THIẾT BỊ (ThietBi_cleaned.csv)
export const equipment = pgTable("equipment", {
  id: serial("id").primaryKey(),
  stt: text("stt"),                    // STT (TT)
  name: text("name").notNull(),        // Tên thiết bị
  code: text("code").notNull(),        // Mã thiết bị (KN.TB.xx)
  
  // Kiểm định và hiệu chuẩn (theo kỳ)
  calibrationFrequency: integer("calibration_frequency"), // Tần suất KĐ cân (KDcan)
  pressureCalibFrequency: integer("pressure_calib_frequency"), // Tần suất KĐ áp kế (KDapke)
  safetyCheckFrequency: integer("safety_check_frequency"), // Tần suất KĐ An toàn (KDantoan)
  maintenanceFrequency: integer("maintenance_frequency"), // Tần suất HC (HC)
  qualificationFrequency: integer("qualification_frequency"), // Tần suất BT (bảo trì) (BT)
  pqFrequency: integer("pq_frequency"), // Tần suất PQ (đánh giá hiệu năng) (PQ)
  
  // Lịch trình hiệu chuẩn, kiểm định (tháng 1-12)
  januarySchedule: text("january_schedule"),  // Tháng 1
  februarySchedule: text("february_schedule"), // Tháng 2
  marchSchedule: text("march_schedule"),      // Tháng 3
  aprilSchedule: text("april_schedule"),      // Tháng 4
  maySchedule: text("may_schedule"),          // Tháng 5
  juneSchedule: text("june_schedule"),        // Tháng 6
  julySchedule: text("july_schedule"),        // Tháng 7
  augustSchedule: text("august_schedule"),    // Tháng 8
  septemberSchedule: text("september_schedule"), // Tháng 9
  octoberSchedule: text("october_schedule"),  // Tháng 10
  novemberSchedule: text("november_schedule"), // Tháng 11
  decemberSchedule: text("december_schedule"), // Tháng 12
  
  // Thông tin thuê thiết bị
  isOutsourced: boolean("is_outsourced"),     // Thuê CQ (thueCQ)
  responsiblePerson: text("responsible_person"), // Người phụ trách (p-incharge)
  
  // Ngày kiểm định và bảo trì
  calibrationDate: date("calibration_date"),  // Ngày KĐ cân (KDcanDate)
  pressureCalibDate: date("pressure_calib_date"), // Ngày KĐ áp kế (KDapkeDate)
  safetyCheckDate: date("safety_check_date"), // Ngày KĐ An toàn (KDantoanDate)
  maintenanceDate: date("maintenance_date"),  // Ngày HC (HCDate)
  maintenanceFrequencyMonths: integer("maintenance_frequency_months"), // Tần suất bảo trì (tháng)
  qualificationDate: date("qualification_date"), // Ngày BT (BTDate)
  
  // Thông tin khác
  note: text("note"),                    // Ghi chú
  status: text("status").notNull().default("active"),
  
  // Thông tin hệ thống
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// THIẾT BỊ (ThietBi_cleaned.csv)
export const equipmentLogs = pgTable("equipment_logs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),         // Tên thiết bị
  code: text("code").notNull(),         // Mã thiết bị
  equipmentGroup: text("equipment_group"), // Nhóm thiết bị
  equipmentType: text("equipment_type"), // Loại thiết bị
  price: real("price"),                 // Nguyên giá
  model: text("model"),                 // Model
  serialNumber: text("serial_number"),  // Serial
  yearManufacture: text("year_manufacture"), // Năm SX
  manufacturer: text("manufacturer"),    // Xuất xứ
  receiveDate: date("receive_date"),     // Ngày nghiệm thu/Bàn giao
  location: text("location"),           // Vị trí
  responsible: text("responsible"),     // Người phụ trách
  
  // Kiểm định, bảo trì, hiệu chuẩn
  lastCalibrationDate: date("last_calibration_date"), // Ngày KĐ cân
  calibrationFrequency: integer("calibration_frequency"), // Tần suất KĐ cân (tháng)
  nextCalibrationDate: date("next_calibration_date"), // Hạn KĐ cân
  
  lastPressureCalibDate: date("last_pressure_calib_date"), // Ngày KĐ áp kế
  pressureCalibFrequency: integer("pressure_calib_frequency"), // Tần suất KĐ áp kế
  nextPressureCalibDate: date("next_pressure_calib_date"), // Hạn KĐ áp kế
  
  lastSafetyCheckDate: date("last_safety_check_date"), // Ngày KĐ An toàn
  safetyCheckFrequency: integer("safety_check_frequency"), // Tần suất KĐ AT (tháng)
  nextSafetyCheckDate: date("next_safety_check_date"), // Hạn KĐ an toàn
  
  lastMaintenanceDate: date("last_maintenance_date"), // Ngày HC (hiệu chuẩn/bảo dưỡng)
  maintenanceFrequency: integer("maintenance_frequency"), // Tần suất HC (tháng)
  nextMaintenanceDate: date("next_maintenance_date"), // Hạn HC
  
  lastQualificationDate: date("last_qualification_date"), // Ngày PQ (đánh giá chất lượng)
  qualificationFrequency: integer("qualification_frequency"), // Tần suất PQ (tháng)
  nextQualificationDate: date("next_qualification_date"), // Hạn PQ
  
  status: text("status").notNull().default("active"),
  note: text("note"),
  
  // Thông tin khác
  supplier: text("supplier"),
  documentNumber: text("document_number"),
  deliveryMethod: text("delivery_method"),
  receiver: text("receiver"),
  
  totalUsageMonths: text("total_usage_months"),
  inventory: text("inventory"),
  
  purchaseDate: date("purchase_date"),
  installDate: date("install_date"),
  
  validationFrequency: text("validation_frequency"),
  lastValidationDate: date("last_validation_date"),
  nextValidationDate: date("next_validation_date"),
  
  iQDate: date("iq_date"),  // Installation Qualification
  oQDate: date("oq_date"),  // Operational Qualification
  pQDate: date("pq_date"),  // Performance Qualification
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

export const inventoryUsage = pgTable("inventory_usage", {
  id: serial("id").primaryKey(),
  inventoryItemId: integer("inventory_item_id").notNull(),
  usageType: text("usage_type").notNull(),
  usageReferenceId: integer("usage_reference_id"),
  quantityUsed: real("quantity_used").notNull(),
  usageDate: timestamp("usage_date").notNull().defaultNow(),
  usedBy: integer("used_by").notNull(),
  notes: text("notes")
});

// Test Request Module
export const testingRequests = pgTable("test_requests_old", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  productId: integer("product_id").notNull(),
  batchNumber: text("batch_number").notNull(),
  formulationId: integer("formulation_id"),
  standardId: integer("standardid").notNull(),
  requestedDate: date("requested_date").notNull().defaultNow(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("pending"),
  priority: text("priority").notNull().default("medium"),
  requestedBy: integer("requested_by").notNull(),
  assignedTo: integer("assigned_to"),
  notes: text("notes")
});

export const testRequestFormulations = pgTable("test_request_formulations", {
  id: serial("id").primaryKey(),
  testRequestId: integer("test_request_id").notNull(),
  formulationId: integer("formulation_id").notNull()
});

export const samples = pgTable("samples", {
  id: serial("id").primaryKey(),
  testRequestId: integer("test_request_id").notNull(),
  sampleCode: text("sample_code").notNull(),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
  receivedDate: date("received_date").notNull().defaultNow(),
  storageCondition: text("storage_condition"),
  status: text("status").notNull().default("received"),
  receivedBy: integer("received_by").notNull()
});

export const testAssignments = pgTable("test_assignments", {
  id: serial("id").primaryKey(),
  testRequestId: integer("test_request_id").notNull(),
  testMethodId: integer("test_method_id").notNull(),
  assignedTo: integer("assigned_to").notNull(),
  assignmentDate: date("assignment_date").notNull().defaultNow(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("assigned"),
  priority: text("priority").notNull().default("medium")
});

export const testResults = pgTable("test_results", {
  id: serial("id").primaryKey(),
  testAssignmentId: integer("test_assignment_id").notNull(),
  resultValue: real("result_value"),
  unit: text("unit"),
  observations: text("observations"),
  meetsCriteria: boolean("meets_criteria"),
  completedAt: timestamp("completed_at"),
  completedBy: integer("completed_by"),
  verifiedBy: integer("verified_by"),
  verifiedAt: timestamp("verified_at")
});

export const testWorksheets = pgTable("test_worksheets", {
  id: serial("id").primaryKey(),
  testAssignmentId: integer("test_assignment_id").notNull(),
  content: text("content"),
  formData: jsonb("form_data"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

// DUNG DỊCH CHUẨN (R2UStandard_cleaned.csv)
export const standardSolutions = pgTable("standard_solutions", {
  id: serial("id").primaryKey(),
  stt: text("stt"),                    // STT
  name: text("name").notNull(),        // Tên dung dịch chuẩn
  code: text("code").notNull(),        // Mã số dung dịch chuẩn
  expMonths: integer("exp_months"),    // Hạn dùng dung dịch (tháng)
  kFactorExpMonths: integer("k_factor_exp_months"), // Hạn dùng hệ số K (tháng)
  maker: text("maker"),                // Người pha
  prepDate: date("prep_date"),         // Ngày pha
  kNumber: text("k_number"),           // Hệ số k
  
  // Kiểm tra hệ số K thứ nhất
  tester1: text("tester1"),            // Người kiểm tra lại lần 1
  testDate1: date("test_date1"),       // Ngày kiểm tra lại lần 1
  kNumber1: text("k_number1"),         // Hệ số k1
  
  // Kiểm tra hệ số K thứ hai
  tester2: text("tester2"),            // Người kiểm tra lại lần 2
  testDate2: date("test_date2"),       // Ngày kiểm tra lại lần 2
  kNumber2: text("k_number2"),         // Hệ số k2
  
  // Kiểm tra hệ số K thứ ba
  tester3: text("tester3"),            // Người kiểm tra lại lần 3
  testDate3: date("test_date3"),       // Ngày kiểm tra lại lần 3
  kNumber3: text("k_number3"),         // Hệ số k3
  
  // Kiểm tra hệ số K thứ tư
  tester4: text("tester4"),            // Người kiểm tra lại lần 4
  testDate4: date("test_date4"),       // Ngày kiểm tra lại lần 4
  kNumber4: text("k_number4"),         // Hệ số k4
  
  // Kiểm tra hệ số K thứ năm
  tester5: text("tester5"),            // Người kiểm tra lại lần 5
  testDate5: date("test_date5"),       // Ngày kiểm tra lại lần 5
  kNumber5: text("k_number5"),         // Hệ số k5
  
  expiryDate: date("expiry_date"),     // Ngày hết hạn
  note: text("note"),                  // Ghi chú
  subCode: text("sub_code"),           // Mã phụ
  
  // Thông tin hệ thống
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// THUỐC THỬ PHA SẴN (Thuocthuphasan.csv)
export const preparedReagents = pgTable("prepared_reagents", {
  id: serial("id").primaryKey(),
  stt: text("stt"),                    // STT
  name: text("name").notNull(),        // Tên thuốc thử
  code: text("code").notNull(),        // Mã số
  expMonths: integer("exp_months"),    // Hạn dùng (tháng)
  maker: text("maker"),                // Người pha
  prepDate: date("prep_date"),         // Ngày pha
  
  // Kiểm tra kết quả lần 1
  testDate1: date("test_date1"),       // Ngày kiểm tra lần 1
  tester1: text("tester1"),            // Người kiểm tra lần 1
  
  // Kiểm tra kết quả lần 2
  testDate2: date("test_date2"),       // Ngày kiểm tra lần 2
  tester2: text("tester2"),            // Người kiểm tra lần 2
  
  // Thông tin hết hạn
  expiryDate: date("expiry_date"),     // Ngày hết hạn
  note: text("note"),                  // Ghi chú
  subCode: text("sub_code"),           // Mã phụ
  
  // Thông tin hệ thống
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull()
});

// Schemas for inserts
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, lastLogin: true });
export const insertPermissionSchema = createInsertSchema(permissions).omit({ id: true });
export const insertPositionPermissionSchema = createInsertSchema(positionPermissions).omit({ id: true, createdAt: true });
export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertStandardSchema = createInsertSchema(standards).omit({ id: true, createdAt: true, approvedAt: true });
export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({ id: true, createdAt: true });
export const insertTestingRequestSchema = createInsertSchema(testingRequests).omit({ id: true });
export const insertTestAssignmentSchema = createInsertSchema(testAssignments).omit({ id: true });
export const insertTestResultSchema = createInsertSchema(testResults).omit({ id: true });
export const insertFormulationSchema = createInsertSchema(formulations).omit({ id: true, createdAt: true });
export const insertFormulationIngredientSchema = createInsertSchema(formulationIngredients).omit({ id: true });
export const insertActiveIngredientSchema = createInsertSchema(activeIngredients).omit({ id: true, createdAt: true });
export const insertProductActiveIngredientSchema = createInsertSchema(productActiveIngredients).omit({ id: true });
export const insertProductionBatchSchema = createInsertSchema(productionBatches).omit({ id: true, createdAt: true });
export const insertExcipientSchema = createInsertSchema(excipients).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTestRequestFormulationSchema = createInsertSchema(testRequestFormulations).omit({ id: true });
export const insertStabilityStudySchema = createInsertSchema(stabilityStudies).omit({ id: true, createdAt: true });
export const insertStabilityTimepointSchema = createInsertSchema(stabilityTimepoints).omit({ id: true, createdAt: true });
export const insertReferenceStandardLogSchema = createInsertSchema(referenceStandardLogs).omit({ id: true, createdAt: true });
export const insertEquipmentLogSchema = createInsertSchema(equipmentLogs).omit({ id: true, createdAt: true });
export const insertStandardSolutionSchema = createInsertSchema(standardSolutions).omit({ id: true, createdAt: true });
export const insertPreparedReagentSchema = createInsertSchema(preparedReagents).omit({ id: true, createdAt: true });
export const insertPharmaceuticalMaterialSchema = createInsertSchema(pharmaceuticalMaterials).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChemicalSchema = createInsertSchema(chemicals).omit({ id: true, createdAt: true });
export const insertEquipmentSchema = createInsertSchema(equipment).omit({ id: true, createdAt: true });
export const insertReferenceStandardSchema = createInsertSchema(referenceStandards).omit({ id: true, createdAt: true });

// Khai báo mới cho hệ thống theo dõi chai
export const testRequests = pgTable("test_requests", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed, rejected
  notes: text("notes"),
  request_date: date("request_date").notNull(),
  completion_date: date("completion_date"),
  requested_by: integer("requested_by").notNull(),
  assigned_to: integer("assigned_to"),
  product_id: integer("product_id"),
  batch_number: text("batch_number"),
  test_type: text("test_type").notNull(), // quality_control, stability, research, validation
  priority: text("priority").default("normal"), // low, normal, high, urgent
  created_at: timestamp("created_at").notNull().defaultNow(),
  created_by: integer("created_by").notNull()
});

export const bottleUsage = pgTable("bottle_usage", {
  id: serial("id").primaryKey(),
  bottle_id: integer("bottle_id").notNull(),
  bottle_type: text("bottle_type").notNull(), // chemical, reference_standard, standard_solution, prepared_reagent
  test_request_id: integer("test_request_id").notNull(),
  usage_date: date("usage_date").notNull(),
  quantity: real("quantity"),
  unit: text("unit"),
  purpose: text("purpose"),
  notes: text("notes"),
  used_by: integer("used_by").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow()
});

export const insertTestRequestSchema = createInsertSchema(testRequests).omit({ id: true, created_at: true });
export const insertBottleUsageSchema = createInsertSchema(bottleUsage).omit({ id: true, created_at: true });

// Types for inserts
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type InsertPositionPermission = z.infer<typeof insertPositionPermissionSchema>;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertStandard = z.infer<typeof insertStandardSchema>;
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InsertTestingRequest = z.infer<typeof insertTestingRequestSchema>;
export type InsertTestRequest = z.infer<typeof insertTestRequestSchema>;
export type InsertTestAssignment = z.infer<typeof insertTestAssignmentSchema>;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;
export type InsertFormulation = z.infer<typeof insertFormulationSchema>;
export type InsertFormulationIngredient = z.infer<typeof insertFormulationIngredientSchema>;
export type InsertActiveIngredient = z.infer<typeof insertActiveIngredientSchema>;
export type InsertProductActiveIngredient = z.infer<typeof insertProductActiveIngredientSchema>;
export type InsertProductionBatch = z.infer<typeof insertProductionBatchSchema>;
export type InsertExcipient = z.infer<typeof insertExcipientSchema>;
export type InsertTestRequestFormulation = z.infer<typeof insertTestRequestFormulationSchema>;
export type InsertStabilityStudy = z.infer<typeof insertStabilityStudySchema>;
export type InsertStabilityTimepoint = z.infer<typeof insertStabilityTimepointSchema>;
export type InsertReferenceStandardLog = z.infer<typeof insertReferenceStandardLogSchema>;
export type InsertEquipmentLog = z.infer<typeof insertEquipmentLogSchema>;
export type InsertStandardSolution = z.infer<typeof insertStandardSolutionSchema>;
export type InsertPreparedReagent = z.infer<typeof insertPreparedReagentSchema>;
export type InsertChemical = z.infer<typeof insertChemicalSchema>;
export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type InsertReferenceStandard = z.infer<typeof insertReferenceStandardSchema>;
export type InsertPharmaceuticalMaterial = z.infer<typeof insertPharmaceuticalMaterialSchema>;

// Types for selects
// User type already defined above with the isadmin field
export type Permission = typeof permissions.$inferSelect;
export type PositionPermission = typeof positionPermissions.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Standard = typeof standards.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type TestingRequest = typeof testingRequests.$inferSelect;
export type TestRequest = typeof testRequests.$inferSelect;
export type TestAssignment = typeof testAssignments.$inferSelect;
export type TestResult = typeof testResults.$inferSelect;
export type Formulation = typeof formulations.$inferSelect;
export type FormulationIngredient = typeof formulationIngredients.$inferSelect; 
export type ActiveIngredient = typeof activeIngredients.$inferSelect;
export type ProductActiveIngredient = typeof productActiveIngredients.$inferSelect;
export type ProductionBatch = typeof productionBatches.$inferSelect;
export type TestMethod = typeof testMethods.$inferSelect;
export type Chemical = typeof chemicals.$inferSelect;
export type Equipment = typeof equipment.$inferSelect;
export type ReferenceStandard = typeof referenceStandards.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type Excipient = typeof excipients.$inferSelect;
export type TestRequestFormulation = typeof testRequestFormulations.$inferSelect;
export type StabilityStudy = typeof stabilityStudies.$inferSelect;
export type StabilityTimepoint = typeof stabilityTimepoints.$inferSelect;
export type ReferenceStandardLog = typeof referenceStandardLogs.$inferSelect;
export type EquipmentLog = typeof equipmentLogs.$inferSelect;
export type StandardSolution = typeof standardSolutions.$inferSelect;
export type PreparedReagent = typeof preparedReagents.$inferSelect;
export type PharmaceuticalMaterial = typeof pharmaceuticalMaterials.$inferSelect;
export type BottleUsage = typeof bottleUsage.$inferSelect;

// Document Management Module
export const standardDocuments = pgTable("standard_documents", {
  id: serial("id").primaryKey(),
  standardId: integer("standard_id").notNull(),
  originalFilename: text("original_filename").notNull(),
  storedFilename: text("stored_filename").notNull(),
  fileType: text("file_type").notNull(), // mime type: application/pdf, application/msword, etc.
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  contentText: text("content_text"), // Extracted text content from the document
  version: text("version").notNull(),
  isLatestVersion: boolean("is_latest_version").notNull().default(true),
  uploadedBy: integer("uploaded_by").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  description: text("description"),
  metadata: jsonb("metadata") // Additional metadata like page count, etc.
});

export const standardDocumentVersions = pgTable("standard_document_versions", {
  id: serial("id").primaryKey(),
  originalDocumentId: integer("original_document_id").notNull(),
  newDocumentId: integer("new_document_id").notNull(),
  changeReason: text("change_reason").notNull(),
  changeDate: timestamp("change_date").notNull().defaultNow(),
  changedBy: integer("changed_by").notNull(),
  diffText: text("diff_text"), // Stored diff between document versions
  changeSummary: jsonb("change_summary") // Structured summary of changes
});

// Relations
export const standardDocumentsRelations = relations(standardDocuments, ({ one }) => ({
  standard: one(standards, {
    fields: [standardDocuments.standardId],
    references: [standards.id]
  }),
  uploader: one(users, {
    fields: [standardDocuments.uploadedBy],
    references: [users.id]
  })
}));

export const standardDocumentVersionsRelations = relations(standardDocumentVersions, ({ one }) => ({
  originalDocument: one(standardDocuments, {
    fields: [standardDocumentVersions.originalDocumentId],
    references: [standardDocuments.id]
  }),
  newDocument: one(standardDocuments, {
    fields: [standardDocumentVersions.newDocumentId],
    references: [standardDocuments.id]
  }),
  changedByUser: one(users, {
    fields: [standardDocumentVersions.changedBy],
    references: [users.id]
  })
}));

// Insert schemas for document management
export const insertStandardDocumentSchema = createInsertSchema(standardDocuments).omit({ 
  id: true, 
  uploadedAt: true 
});

export const insertStandardDocumentVersionSchema = createInsertSchema(standardDocumentVersions).omit({ 
  id: true, 
  changeDate: true 
});

// Types for inserts
export type InsertStandardDocument = z.infer<typeof insertStandardDocumentSchema>;
export type InsertStandardDocumentVersion = z.infer<typeof insertStandardDocumentVersionSchema>;

// Types for selects
export type StandardDocument = typeof standardDocuments.$inferSelect;
export type StandardDocumentVersion = typeof standardDocumentVersions.$inferSelect;
