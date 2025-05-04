-- Initialize database schema for the pharmaceutical laboratory management system

-- Users table for authentication and user management
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    fullName VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL,
    avatarUrl VARCHAR(255),
    isActive BOOLEAN DEFAULT TRUE,
    password VARCHAR(100) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    lastLogin TIMESTAMP
);

-- Roles for permission management
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB NOT NULL DEFAULT '[]',
    isSystemRole BOOLEAN DEFAULT FALSE
);

-- Activity logs for audit trail
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    userId INTEGER NOT NULL REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    details JSONB,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product categories for categorizing products
CREATE TABLE IF NOT EXISTS product_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

-- Products table for drug products
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    sequence INTEGER,
    registrationNumber VARCHAR(50),
    dosageForm VARCHAR(50),
    categoryId INTEGER REFERENCES product_categories(id),
    description TEXT,
    attributes JSONB,
    status VARCHAR(20) DEFAULT 'draft', -- draft, development, active, discontinued
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Formulations table for product formulations
CREATE TABLE IF NOT EXISTS formulations (
    id SERIAL PRIMARY KEY,
    productId INTEGER REFERENCES products(id) NOT NULL,
    version VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    effectiveDate DATE,
    expiryDate DATE,
    status VARCHAR(20) DEFAULT 'draft', -- draft, approved, obsolete
    description TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Formulation ingredients for detailing ingredients in formulations
CREATE TABLE IF NOT EXISTS formulation_ingredients (
    id SERIAL PRIMARY KEY,
    formulationId INTEGER REFERENCES formulations(id) NOT NULL,
    type VARCHAR(20) NOT NULL, -- active, excipient
    itemId INTEGER NOT NULL, -- references either active_ingredients or excipients
    quantity DECIMAL(10, 4) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    function VARCHAR(50)
);

-- Active ingredients table
CREATE TABLE IF NOT EXISTS active_ingredients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    casNumber VARCHAR(50),
    molecularFormula VARCHAR(100),
    molecularWeight DECIMAL(10, 4),
    standardId INTEGER,
    description TEXT,
    properties JSONB,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP
);

-- Product active ingredients for quick access to ingredients per product
CREATE TABLE IF NOT EXISTS product_active_ingredients (
    id SERIAL PRIMARY KEY,
    productId INTEGER REFERENCES products(id) NOT NULL,
    activeIngredientId INTEGER REFERENCES active_ingredients(id) NOT NULL,
    quantity DECIMAL(10, 4),
    unit VARCHAR(20),
    UNIQUE(productId, activeIngredientId)
);

-- Excipients table for non-active ingredients
CREATE TABLE IF NOT EXISTS excipients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    properties JSONB,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP
);

-- Production batches for batch tracking
CREATE TABLE IF NOT EXISTS production_batches (
    id SERIAL PRIMARY KEY,
    batchNumber VARCHAR(50) UNIQUE NOT NULL,
    formulationId INTEGER REFERENCES formulations(id) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    manufactureDate DATE NOT NULL,
    expiryDate DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'planned', -- planned, in_progress, completed, released, quarantined, rejected
    notes TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Standards table for quality standards
CREATE TABLE IF NOT EXISTS standards (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    version VARCHAR(20) NOT NULL,
    productId INTEGER REFERENCES products(id) NOT NULL,
    formulationId INTEGER REFERENCES formulations(id),
    effectiveDate DATE,
    description TEXT,
    status VARCHAR(20) DEFAULT 'draft', -- draft, review, approved, obsolete
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL,
    approvedBy INTEGER REFERENCES users(id),
    approvedAt TIMESTAMP
);

-- Standard versions for tracking changes to standards
CREATE TABLE IF NOT EXISTS standard_versions (
    id SERIAL PRIMARY KEY,
    standardId INTEGER REFERENCES standards(id) NOT NULL,
    versionNumber VARCHAR(20) NOT NULL,
    changeDetails TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Test methods for defining testing procedures
CREATE TABLE IF NOT EXISTS test_methods (
    id SERIAL PRIMARY KEY,
    standardId INTEGER REFERENCES standards(id) NOT NULL,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    procedure TEXT,
    acceptanceCriteria TEXT,
    category VARCHAR(50),
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Test method materials for materials needed for testing
CREATE TABLE IF NOT EXISTS test_method_materials (
    id SERIAL PRIMARY KEY,
    testMethodId INTEGER REFERENCES test_methods(id) NOT NULL,
    type VARCHAR(20) NOT NULL, -- chemical, equipment, reference_standard
    itemId INTEGER NOT NULL, -- references one of the inventory items
    quantity DECIMAL(10, 2),
    unit VARCHAR(20)
);

-- Specification items for standard specifications
CREATE TABLE IF NOT EXISTS specification_items (
    id SERIAL PRIMARY KEY,
    standardId INTEGER REFERENCES standards(id) NOT NULL,
    testMethodId INTEGER REFERENCES test_methods(id) NOT NULL,
    parameter VARCHAR(100) NOT NULL,
    requirement TEXT NOT NULL,
    lowerLimit DECIMAL(10, 4),
    upperLimit DECIMAL(10, 4),
    unit VARCHAR(20)
);

-- Inventory items table for all inventory
CREATE TABLE IF NOT EXISTS inventory_items (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL, -- chemical, equipment, reference_standard
    status VARCHAR(20) DEFAULT 'active', -- active, depleted, expired, maintenance
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) NOT NULL
);

-- Chemicals table for chemical inventory
CREATE TABLE IF NOT EXISTS chemicals (
    id SERIAL PRIMARY KEY,
    inventoryItemId INTEGER REFERENCES inventory_items(id) NOT NULL,
    manufacturer VARCHAR(100),
    lotNumber VARCHAR(50),
    casNumber VARCHAR(50),
    mfgDate DATE,
    expDate DATE,
    openDate DATE,
    initialQuantity DECIMAL(10, 2) NOT NULL,
    currentQuantity DECIMAL(10, 2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    minQuantity DECIMAL(10, 2),
    storageCondition VARCHAR(100)
);

-- Reference standards for reference materials
CREATE TABLE IF NOT EXISTS reference_standards (
    id SERIAL PRIMARY KEY,
    inventoryItemId INTEGER REFERENCES inventory_items(id) NOT NULL,
    manufacturer VARCHAR(100),
    lotNumber VARCHAR(50),
    casNumber VARCHAR(50),
    purity DECIMAL(5, 2),
    mfgDate DATE,
    expDate DATE,
    quantity DECIMAL(10, 2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    storageCondition VARCHAR(100)
);

-- Equipment table for equipment inventory
CREATE TABLE IF NOT EXISTS equipment (
    id SERIAL PRIMARY KEY,
    inventoryItemId INTEGER REFERENCES inventory_items(id) NOT NULL,
    model VARCHAR(100),
    serialNumber VARCHAR(50),
    manufacturer VARCHAR(100),
    lastCalibration DATE,
    nextCalibration DATE,
    location VARCHAR(100)
);

-- Inventory usage for tracking usage of inventory
CREATE TABLE IF NOT EXISTS inventory_usage (
    id SERIAL PRIMARY KEY,
    inventoryItemId INTEGER REFERENCES inventory_items(id) NOT NULL,
    usedBy INTEGER REFERENCES users(id) NOT NULL,
    usedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    quantity DECIMAL(10, 2),
    unit VARCHAR(20),
    purpose VARCHAR(100),
    testRequestId INTEGER
);

-- Test requests for requesting tests
CREATE TABLE IF NOT EXISTS test_requests (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    productId INTEGER REFERENCES products(id) NOT NULL,
    batchNumber VARCHAR(50),
    formulationId INTEGER REFERENCES formulations(id),
    standardId INTEGER REFERENCES standards(id) NOT NULL,
    requestedDate DATE NOT NULL,
    dueDate DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, in_progress, completed, cancelled
    priority VARCHAR(20) NOT NULL DEFAULT 'medium', -- low, medium, high, urgent
    requestedBy INTEGER REFERENCES users(id) NOT NULL,
    assignedTo INTEGER REFERENCES users(id),
    notes TEXT
);

-- Test request formulations for linking test requests to formulations
CREATE TABLE IF NOT EXISTS test_request_formulations (
    id SERIAL PRIMARY KEY,
    testRequestId INTEGER REFERENCES test_requests(id) NOT NULL,
    formulationId INTEGER REFERENCES formulations(id) NOT NULL,
    notes TEXT
);

-- Samples table for test samples
CREATE TABLE IF NOT EXISTS samples (
    id SERIAL PRIMARY KEY,
    testRequestId INTEGER REFERENCES test_requests(id) NOT NULL,
    sampleCode VARCHAR(50) NOT NULL,
    quantity DECIMAL(10, 2),
    unit VARCHAR(20),
    collectedBy INTEGER REFERENCES users(id),
    collectedAt TIMESTAMP,
    status VARCHAR(20) DEFAULT 'collected' -- collected, in_testing, completed, disposed
);

-- Test assignments for assigning tests
CREATE TABLE IF NOT EXISTS test_assignments (
    id SERIAL PRIMARY KEY,
    testRequestId INTEGER REFERENCES test_requests(id) NOT NULL,
    testMethodId INTEGER REFERENCES test_methods(id) NOT NULL,
    assignedTo INTEGER REFERENCES users(id) NOT NULL,
    assignmentDate DATE NOT NULL,
    dueDate DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'assigned', -- assigned, in_progress, completed, verified, rejected
    priority VARCHAR(20) DEFAULT 'medium', -- low, medium, high, urgent
    notes TEXT
);

-- Test results for test outcomes
CREATE TABLE IF NOT EXISTS test_results (
    id SERIAL PRIMARY KEY,
    testAssignmentId INTEGER REFERENCES test_assignments(id) NOT NULL,
    resultValue DECIMAL(10, 4),
    unit VARCHAR(20),
    observations TEXT,
    meetsCriteria BOOLEAN NOT NULL,
    completedAt TIMESTAMP,
    completedBy INTEGER REFERENCES users(id),
    verifiedBy INTEGER REFERENCES users(id),
    verifiedAt TIMESTAMP
);

-- Test worksheets for documenting test procedures
CREATE TABLE IF NOT EXISTS test_worksheets (
    id SERIAL PRIMARY KEY,
    testAssignmentId INTEGER REFERENCES test_assignments(id) NOT NULL,
    content TEXT,
    rawData JSONB,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP
);

-- Insert initial admin user with bcrypt hashed password 'admin123'
INSERT INTO users (username, email, fullName, role, password)
VALUES ('admin', 'admin@example.com', 'Admin User', 'admin', '$2b$10$3euPcmQFCiblsZeEu5s7p.8unqFRGtpUC9yUZYpS/Qex0Z5gGP5fW')
ON CONFLICT (username) DO NOTHING;

-- Insert roles
INSERT INTO roles (name, description, permissions, isSystemRole)
VALUES 
    ('admin', 'Administrator with full system access', '["all"]', true),
    ('lab_manager', 'Laboratory manager with test oversight', '["manage_tests", "manage_users", "view_reports"]', true),
    ('analyst', 'Laboratory analyst to perform tests', '["perform_tests", "enter_results"]', true),
    ('qa_officer', 'Quality assurance officer', '["review_results", "manage_standards"]', true),
    ('inventory_manager', 'Inventory manager', '["manage_inventory"]', true)
ON CONFLICT (name) DO NOTHING;

-- Insert product categories
INSERT INTO product_categories (name, description)
VALUES 
    ('Tablets', 'Oral solid dosage forms'),
    ('Capsules', 'Hard or soft gelatin capsules'),
    ('Injections', 'Injectable pharmaceutical products'),
    ('Syrups', 'Oral liquid dosage forms'),
    ('Creams', 'Topical semi-solid preparations')
ON CONFLICT DO NOTHING;