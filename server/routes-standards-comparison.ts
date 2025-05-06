import { Express, Request, Response } from 'express';
import { Database } from 'better-sqlite3';
import { db, sqlite } from './db-sqlite';
import { formatDate } from '../client/src/lib/utils';
import { isAuthenticated, allowPublicAccess } from './middleware';
import path from 'path';
import fs from 'fs';

export function registerStandardsComparisonRoutes(app: Express) {
  /**
   * Get comparison data for standards by product
   */
  app.get('/api/standards/product/:productId/comparison', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ success: false, message: 'Mã sản phẩm không hợp lệ' });
      }

      // Get product info
      const product = db.prepare(`
        SELECT * FROM products WHERE id = ?
      `).get(productId);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }

      // Get all standards for this product
      const standards = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE product_id = ?
        ORDER BY created_at DESC
      `).all(productId);

      // Get documents associated with each standard
      const standardsWithDocuments = standards.map((standard: any) => {
        const documents = db.prepare(`
          SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
                 file_type as fileType, uploaded_at as uploadedAt
          FROM standard_documents
          WHERE code = ? AND version = ?
        `).all(standard.code, standard.version);

        return {
          ...standard,
          documents
        };
      });

      res.json({
        success: true,
        product,
        standards: standardsWithDocuments,
        comparisonAvailable: standards.length >= 2
      });
    } catch (error: any) {
      console.error('Error fetching standards comparison data:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy dữ liệu so sánh tiêu chuẩn'
      });
    }
  });

  /**
   * Compare two specific standards
   */
  app.get('/api/standards/compare', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { standard1Id, standard2Id } = req.query;
      
      if (!standard1Id || !standard2Id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Phải cung cấp ID của hai tiêu chuẩn để so sánh' 
        });
      }

      // Get standard 1
      const standard1 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard1Id);

      // Get standard 2
      const standard2 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard2Id);

      if (!standard1 || !standard2) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy một hoặc cả hai tiêu chuẩn đã chọn' 
        });
      }

      // Get associated documents
      const documents1 = db.prepare(`
        SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
               file_type as fileType, uploaded_at as uploadedAt
        FROM standard_documents
        WHERE code = ? AND version = ?
      `).all(standard1.code, standard1.version);

      const documents2 = db.prepare(`
        SELECT id, code, name, version, file_name as fileName, file_size as fileSize, 
               file_type as fileType, uploaded_at as uploadedAt
        FROM standard_documents
        WHERE code = ? AND version = ?
      `).all(standard2.code, standard2.version);

      // Add documents to the standards
      standard1.documents = documents1;
      standard2.documents = documents2;

      // Get product info
      let product = null;
      if (standard1.productId) {
        product = db.prepare(`
          SELECT * FROM products WHERE id = ?
        `).get(standard1.productId);
      }

      // Simple diff analysis (can be enhanced later)
      const comparisonResults = {
        requirementsChanged: standard1.requirements !== standard2.requirements,
        detailsChanged: standard1.details !== standard2.details,
        statusChanged: standard1.status !== standard2.status,
        effectiveDateChanged: standard1.effectiveDate !== standard2.effectiveDate,
        expiryDateChanged: standard1.expiryDate !== standard2.expiryDate,
        descriptionChanged: standard1.description !== standard2.description
      };

      res.json({
        success: true,
        product,
        standard1,
        standard2,
        comparisonResults
      });
    } catch (error: any) {
      console.error('Error comparing standards:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi so sánh tiêu chuẩn'
      });
    }
  });
  
  /**
   * Generate a report for standards comparison
   */
  app.get('/api/standards/comparison-report', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { standard1Id, standard2Id, format = 'html' } = req.query;
      
      if (!standard1Id || !standard2Id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Phải cung cấp ID của hai tiêu chuẩn để tạo báo cáo so sánh' 
        });
      }

      // Get standard 1 & 2 (similar queries as above)
      const standard1 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard1Id);

      const standard2 = db.prepare(`
        SELECT id, code, name, version, product_id as productId, status, 
               created_at as createdAt, details, requirements, effective_date as effectiveDate, 
               expiry_date as expiryDate, description
        FROM standards
        WHERE id = ?
      `).get(standard2Id);

      if (!standard1 || !standard2) {
        return res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy một hoặc cả hai tiêu chuẩn đã chọn' 
        });
      }

      // Get product info
      let productName = 'Unknown';
      if (standard1.productId) {
        const product = db.prepare(`
          SELECT name FROM products WHERE id = ?
        `).get(standard1.productId);
        if (product) {
          productName = product.name;
        }
      }

      // Generate report based on format
      if (format === 'html') {
        // Generate HTML report
        const reportHtml = `
          <!DOCTYPE html>
          <html lang="vi">
          <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Báo Cáo So Sánh Tiêu Chuẩn - ${standard1.code}</title>
              <style>
                  body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
                  .header { text-align: center; margin-bottom: 30px; }
                  .report-title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
                  .report-subtitle { font-size: 16px; color: #666; }
                  .comparison-section { margin-bottom: 20px; }
                  .section-title { font-size: 18px; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
                  .comparison-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                  .comparison-table th, .comparison-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  .comparison-table th { background-color: #f5f5f5; }
                  .highlight-change { background-color: #fff9c4; }
                  .footer { margin-top: 40px; font-size: 12px; color: #666; text-align: center; }
              </style>
          </head>
          <body>
              <div class="header">
                  <div class="report-title">Báo Cáo So Sánh Tiêu Chuẩn</div>
                  <div class="report-subtitle">${productName} - ${standard1.code}</div>
                  <div class="report-subtitle">Ngày tạo báo cáo: ${new Date().toLocaleDateString('vi-VN')}</div>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Thông tin cơ bản</h2>
                  <table class="comparison-table">
                      <tr>
                          <th style="width: 20%">Thuộc tính</th>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr>
                          <td>Mã tiêu chuẩn</td>
                          <td>${standard1.code}</td>
                          <td>${standard2.code}</td>
                      </tr>
                      <tr>
                          <td>Tên tiêu chuẩn</td>
                          <td>${standard1.name}</td>
                          <td>${standard2.name}</td>
                      </tr>
                      <tr class="${standard1.status !== standard2.status ? 'highlight-change' : ''}">
                          <td>Trạng thái</td>
                          <td>${standard1.status}</td>
                          <td>${standard2.status}</td>
                      </tr>
                      <tr class="${standard1.effectiveDate !== standard2.effectiveDate ? 'highlight-change' : ''}">
                          <td>Ngày hiệu lực</td>
                          <td>${standard1.effectiveDate || 'N/A'}</td>
                          <td>${standard2.effectiveDate || 'N/A'}</td>
                      </tr>
                      <tr class="${standard1.expiryDate !== standard2.expiryDate ? 'highlight-change' : ''}">
                          <td>Ngày hết hạn</td>
                          <td>${standard1.expiryDate || 'N/A'}</td>
                          <td>${standard2.expiryDate || 'N/A'}</td>
                      </tr>
                      <tr>
                          <td>Ngày tạo</td>
                          <td>${new Date(standard1.createdAt).toLocaleDateString('vi-VN')}</td>
                          <td>${new Date(standard2.createdAt).toLocaleDateString('vi-VN')}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Mô tả</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.description !== standard2.description ? 'highlight-change' : ''}">
                          <td>${standard1.description || 'Không có mô tả'}</td>
                          <td>${standard2.description || 'Không có mô tả'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Chi tiết</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.details !== standard2.details ? 'highlight-change' : ''}">
                          <td>${standard1.details || 'Không có chi tiết'}</td>
                          <td>${standard2.details || 'Không có chi tiết'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="comparison-section">
                  <h2 class="section-title">Yêu cầu</h2>
                  <table class="comparison-table">
                      <tr>
                          <th>Phiên bản ${standard1.version}</th>
                          <th>Phiên bản ${standard2.version}</th>
                      </tr>
                      <tr class="${standard1.requirements !== standard2.requirements ? 'highlight-change' : ''}">
                          <td>${standard1.requirements || 'Không có yêu cầu'}</td>
                          <td>${standard2.requirements || 'Không có yêu cầu'}</td>
                      </tr>
                  </table>
              </div>
              
              <div class="footer">
                  <p>Báo cáo này được tạo tự động bởi Hệ thống Quản lý Tiêu chuẩn.</p>
              </div>
          </body>
          </html>
        `;

        // Return HTML report
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="comparison-report-${standard1.code}-${standard1.version}-${standard2.version}.html"`);
        return res.send(reportHtml);
      } else {
        // JSON format as default
        return res.json({
          success: true,
          report: {
            product: productName,
            standard1: {
              id: standard1.id,
              code: standard1.code,
              name: standard1.name,
              version: standard1.version,
              status: standard1.status,
              createdAt: standard1.createdAt,
              effectiveDate: standard1.effectiveDate,
              expiryDate: standard1.expiryDate,
              description: standard1.description,
              details: standard1.details,
              requirements: standard1.requirements
            },
            standard2: {
              id: standard2.id,
              code: standard2.code,
              name: standard2.name,
              version: standard2.version,
              status: standard2.status,
              createdAt: standard2.createdAt,
              effectiveDate: standard2.effectiveDate,
              expiryDate: standard2.expiryDate,
              description: standard2.description,
              details: standard2.details,
              requirements: standard2.requirements
            },
            changes: {
              requirementsChanged: standard1.requirements !== standard2.requirements,
              detailsChanged: standard1.details !== standard2.details,
              statusChanged: standard1.status !== standard2.status,
              effectiveDateChanged: standard1.effectiveDate !== standard2.effectiveDate,
              expiryDateChanged: standard1.expiryDate !== standard2.expiryDate,
              descriptionChanged: standard1.description !== standard2.description
            }
          }
        });
      }
    } catch (error: any) {
      console.error('Error generating standards comparison report:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tạo báo cáo so sánh tiêu chuẩn'
      });
    }
  });
}
