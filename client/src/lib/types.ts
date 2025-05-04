// Define types for frontend use
// Most of these mirror the types from shared/schema.ts but with some frontend-specific adjustments

// Auth
export interface AuthUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roleId: number;
  avatarUrl?: string;
  isActive: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  password: string;
  email: string;
  fullName: string;
  roleId: number;
}

// Dashboard
export interface DashboardStats {
  testRequests: number;
  products: number;
  expiringItems: number;
  passRate: string;
}

export interface DashboardData {
  stats: DashboardStats;
  recentAssignments: TestAssignment[];
  expiringItems: Array<Chemical | ReferenceStandard>;
}

// Test-related types
export interface TestRequest {
  id: number;
  code: string;
  productId: number;
  batchNumber: string;
  formulationId?: number;
  standardId: number;
  requestedDate: string;
  dueDate: string;
  status: TestRequestStatus;
  priority: Priority;
  requestedBy: number;
  assignedTo?: number;
  notes?: string;
}

export interface TestAssignment {
  id: number;
  testRequestId: number;
  testMethodId: number;
  assignedTo: number;
  assignmentDate: string;
  dueDate: string;
  status: TestAssignmentStatus;
  priority: Priority;
  
  // Frontend display properties (joined data)
  product?: {
    id: number;
    name: string;
  };
  testMethod?: {
    id: number;
    name: string;
  };
  assignee?: {
    id: number;
    fullName: string;
    avatarUrl?: string;
  };
}

export interface TestResult {
  id: number;
  testAssignmentId: number;
  resultValue?: number;
  unit?: string;
  observations?: string;
  meetsCriteria: boolean;
  completedAt?: string;
  completedBy?: number;
  verifiedBy?: number;
  verifiedAt?: string;
}

// Product-related types
export interface Product {
  id: number;
  code: string;
  name: string;
  registrationNumber?: string;
  categoryId: number;
  description?: string;
  attributes?: Record<string, any>;
  status: ProductStatus;
  createdAt: string;
  createdBy: number;
}

export interface Formulation {
  id: number;
  productId: number;
  version: string;
  name: string;
  code: string;
  effectiveDate?: string;
  expiryDate?: string;
  status: FormulationStatus;
  description?: string;
  createdBy: number;
  createdAt: string;
}

// Standard-related types
export interface Standard {
  id: number;
  code: string;
  name: string;
  version: string;
  productId: number;
  formulationId?: number;
  effectiveDate?: string;
  description?: string;
  status: StandardStatus;
  createdBy: number;
  createdAt: string;
  approvedBy?: number;
  approvedAt?: string;
}

export interface TestMethod {
  id: number;
  standardId: number;
  code: string;
  name: string;
  description?: string;
  procedure?: string;
  acceptanceCriteria?: string;
  category?: string;
  createdBy: number;
  createdAt: string;
}

// Inventory-related types
export interface InventoryItem {
  id: number;
  code: string;
  name: string;
  type: InventoryItemType;
  status: InventoryItemStatus;
  createdAt: string;
  createdBy: number;
}

export interface Chemical {
  id: number;
  inventoryItemId: number;
  manufacturer?: string;
  lotNumber?: string;
  casNumber?: string;
  mfgDate?: string;
  expDate?: string;
  openDate?: string;
  initialQuantity: number;
  currentQuantity: number;
  unit: string;
  minQuantity?: number;
  storageCondition?: string;
  
  // Frontend display properties (joined data)
  name?: string;
  code?: string;
}

export interface ReferenceStandard {
  id: number;
  inventoryItemId: number;
  manufacturer?: string;
  lotNumber?: string;
  casNumber?: string;
  purity?: number;
  mfgDate?: string;
  expDate?: string;
  quantity: number;
  unit: string;
  storageCondition?: string;
  
  // Frontend display properties (joined data)
  name?: string;
  code?: string;
}

export interface Equipment {
  id: number;
  inventoryItemId: number;
  model?: string;
  serialNumber?: string;
  manufacturer?: string;
  lastCalibration?: string;
  nextCalibration?: string;
  location?: string;
  
  // Frontend display properties (joined data)
  name?: string;
  code?: string;
}

// User-related types
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roleId: number;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
  permissions: string[];
  isSystemRole: boolean;
}

// Enums
export type TestRequestStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TestAssignmentStatus = 'assigned' | 'in_progress' | 'completed' | 'verified' | 'rejected';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type ProductStatus = 'draft' | 'development' | 'active' | 'discontinued';
export type FormulationStatus = 'draft' | 'approved' | 'obsolete';
export type StandardStatus = 'draft' | 'review' | 'approved' | 'obsolete';
export type InventoryItemType = 'chemical' | 'equipment' | 'reference_standard';
export type InventoryItemStatus = 'active' | 'depleted' | 'expired' | 'maintenance';

// Chart Data
export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string;
    borderWidth?: number;
  }[];
}

// Upcoming Deadline
export interface Deadline {
  id: number;
  title: string;
  dueDate: string;
  type: 'report' | 'test' | 'maintenance';
  priority: Priority;
  daysRemaining: number;
}

// Inventory Alert
export interface InventoryAlert {
  id: number;
  name: string;
  type: 'expiring' | 'low_stock';
  details: string;
  criticalDate?: string;
}
