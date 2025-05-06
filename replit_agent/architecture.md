# Architecture Overview

## 1. Overview

This repository contains a Pharmaceutical Laboratory Information Management System (Pharma LIMS) designed to manage pharmaceutical laboratory operations, including product standards, chemical inventory tracking, testing procedures, and quality control workflows.

The application follows a modern web architecture with a React frontend and a Node.js Express backend. The system uses a hybrid database approach, primarily utilizing SQLite for local development and data persistence, with provisions for PostgreSQL in production environments.

## 2. System Architecture

### High-Level Architecture

The system follows a client-server architecture with clear separation of concerns:

- **Frontend**: React-based single-page application (SPA) built with Vite, leveraging Shadcn UI components and TailwindCSS for styling
- **Backend**: Express.js API server providing RESTful endpoints and handling business logic
- **Database**: Primarily SQLite for development with optional PostgreSQL support for production
- **Authentication**: Session-based authentication using Passport.js
- **File Storage**: Local file system for document storage and management

### Key Architectural Patterns

- **MVC Pattern**: The backend follows an MVC-like structure (without explicit view controllers)
- **Repository Pattern**: Database interactions are abstracted through a storage interface
- **API-First Design**: Clear REST API interfaces between client and server
- **Progressive Enhancement**: Core functionality works with basic JavaScript, enhanced with React

## 3. Key Components

### Frontend

- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **UI Components**: 
  - Radix UI primitives
  - Shadcn UI components
  - TailwindCSS for styling
- **State Management**: React Query for server state, React Context for application state
- **Form Handling**: React Hook Form with Zod validation
- **Rich Text Editing**: CKEditor and TinyMCE integrations

### Backend

- **Framework**: Express.js with TypeScript
- **API Routing**: Modular route handlers organized by feature
- **Authentication**: Passport.js with session-based authentication
- **Data Access**: 
  - Drizzle ORM for database interactions
  - Custom SQL for complex queries
- **File Handling**: Multer for file uploads
- **Data Validation**: Zod schemas

### Database

- **Primary Database**: SQLite (via better-sqlite3)
- **ORM**: Drizzle ORM with schema definitions
- **Schema Design**: 
  - Core tables: users, products, standards, chemicals, formulations
  - Join tables: product_active_ingredients, standard_formulations
  - Tracking tables: activity_logs, bottle_usage, test_requests
- **Migration Strategy**: Script-based migrations

### Authentication & Authorization

- **Authentication**: Session-based using Passport.js with local strategy
- **Session Storage**: In-memory store for development, PostgreSQL/connect-pg-simple in production
- **Password Security**: bcrypt for password hashing
- **Role-Based Access Control**: Role-based middleware (isAdmin, isAnalyst, etc.)

### Document Management

- **Storage**: Local file system in designated upload directories
- **Processing**: PDF parsing using pdf-parse, document extraction using textract
- **Analysis**: Basic text analysis using regex patterns with AI-integration capabilities

## 4. Data Flow

### Main User Flows

1. **Authentication Flow**:
   - User login via username/password
   - Server validates credentials and creates session
   - Session maintains user identity across requests

2. **Product Standards Management**:
   - Creation of pharmaceutical standards
   - Association with products and formulations
   - Version control and approval workflow

3. **Chemical Inventory Tracking**:
   - Registration of chemical bottles
   - Tracking usage across test requests
   - Monitoring expiration and availability

4. **Testing Workflow**:
   - Test request creation
   - Bottle/reagent usage tracking
   - Results recording and validation

5. **Document Analysis**:
   - Document upload and parsing
   - Extraction of key information
   - Integration with standards and methods

### Data Storage Flow

- User data and authentication records stored in users table
- Product and formulation data in respective tables
- Chemical inventory tracking in chemicals and chemical_bottles tables
- Test requests and results in test_requests and related tables
- Documents stored in filesystem with metadata in database

## 5. External Dependencies

### Core Dependencies

- **React**: Frontend framework
- **Express**: Backend API framework
- **SQLite/PostgreSQL**: Database engines
- **Drizzle ORM**: Database access
- **Passport.js**: Authentication
- **TailwindCSS**: Styling
- **Radix UI/Shadcn UI**: UI component libraries
- **React Query**: API data fetching and caching
- **Zod**: Schema validation

### Document Processing

- **pdf-parse**: PDF text extraction
- **textract**: General document text extraction
- **mammoth**: Word document processing

### Development Tools

- **TypeScript**: Type safety
- **Vite**: Frontend build tool
- **ESBuild**: Backend build tool
- **Drizzle Kit**: Database schema management

## 6. Deployment Strategy

The application is configured for deployment in multiple environments:

### Development Environment

- Local development using SQLite database
- Vite dev server for frontend hot reloading
- Node.js with tsx for backend TypeScript execution

### Production Environment

- Replit serverless environment as primary deployment target
- Build process:
  - Frontend: Vite build for static assets
  - Backend: ESBuild for Node.js bundle
- Database: PostgreSQL via Neon serverless in production
- Static assets served by Express

### Scaling Strategy

- Stateless application design
- Database connections pooling
- Separate file storage from application servers
- Potential for microservice decomposition in future

### Monitoring and Logging

- Basic HTTP request logging
- Error handling and reporting
- Activity logging in database for audit trail

---

This architecture document provides a high-level overview of the system's structure and key components. The application is designed to be extensible and maintainable, with clear separation of concerns and modern best practices for web application development.