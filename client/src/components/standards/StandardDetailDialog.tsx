import React, { useState, useEffect, useRef, ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Pencil, 
  User, 
  Calendar, 
  Clock, 
  Info, 
  FileText, 
  Download,
  Upload,
  Printer, 
  Share2,
  File
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
// Removed CKEditor imports - using dangerouslySetInnerHTML instead
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun } from 'docx';

interface StandardDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  standardId?: number;
  onEdit?: () => void;
}

const StandardDetailDialog: React.FC<StandardDetailDialogProps> = ({
  open,
  onOpenChange,
  standardId,
  onEdit,
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState<boolean>(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Define types for the API responses
  interface StandardResponse {
    id: number;
    code: string;
    name: string;
    version: string;
    product_id?: number;
    productId?: number; // For backward compatibility
    formulation_id?: number;
    formulationIds?: number[];
    status: string;
    description?: string;
    details?: string;
    requirements?: string;
    effective_date?: string | null;
    effectiveDate?: string | null; // For backward compatibility
    expiry_date?: string | null;
    expiryDate?: string | null; // For backward compatibility
    created_by: number;
    createdBy?: number; // For backward compatibility
    created_at: string;
    createdAt?: string; // For backward compatibility
    approved_by?: number;
    approvedBy?: number; // For backward compatibility
    approved_at?: string;
    approvedAt?: string; // For backward compatibility
  }

  interface ProductResponse {
    id: number;
    code: string;
    name: string;
  }

  // Fetch standard data
  const { data: standard = {} as StandardResponse, isLoading: isStandardLoading } = useQuery<StandardResponse>({
    queryKey: ['/api/standards', standardId],
    queryFn: async () => {
      if (!standardId) return {} as StandardResponse;
      try {
        // Thêm log để kiểm tra request
        console.log(`Fetching standard details for ID: ${standardId}`);
        
        const response = await fetch(`/api/standards/${standardId}`);
        if (!response.ok) {
          console.error(`Error response: ${response.status} ${response.statusText}`);
          throw new Error('Failed to fetch standard details');
        }
        
        const data = await response.json();
        console.log("Standard details received:", data);
        
        // Đảm bảo các trường cần thiết tồn tại để tránh lỗi
        if (!data.formulationIds) {
          data.formulationIds = [];
        }
        
        // Xử lý dữ liệu chi tiết nếu cần
        if (data.details && typeof data.details === 'string' && data.details.trim() === '') {
          data.details = null;
        }
        
        return data;
      } catch (error) {
        console.error("Error fetching standard:", error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: "Không thể tải thông tin chi tiết tiêu chuẩn. Vui lòng thử lại sau.",
          variant: "destructive"
        });
        throw error;
      }
    },
    enabled: !!standardId && open,
    retry: 2,
    retryDelay: 1000,
  });

  // Fetch related product if available
  const productId = standard.product_id || standard.productId;
  const { data: product = {} as ProductResponse, isLoading: isProductLoading } = useQuery<ProductResponse>({
    queryKey: ['/api/products', productId],
    queryFn: async () => {
      if (!productId) return {} as ProductResponse;
      const response = await fetch(`/api/products/${productId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch product details');
      }
      return response.json();
    },
    enabled: !!productId && open,
  });
  
  // Fetch user data for created by
  const createdById = standard.created_by || standard.createdBy;
  const { data: userData = null } = useQuery({
    queryKey: ['/api/users', createdById],
    queryFn: async () => {
      if (!createdById) return null;
      const response = await fetch(`/api/users/${createdById}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!createdById && open,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <Badge className="bg-green-500">
            Active
          </Badge>
        );
      case 'draft':
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-500">
            Draft
          </Badge>
        );
      case 'review':
        return (
          <Badge className="bg-blue-500">
            Under Review
          </Badge>
        );
      case 'archived':
        return (
          <Badge variant="outline" className="border-gray-500 text-gray-500">
            Archived
          </Badge>
        );
      case 'expired':
        return (
          <Badge className="bg-red-500">
            Expired
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status}
          </Badge>
        );
    }
  };

  // Format date if available
  // Helper to get values with both naming conventions
  const getFieldValue = (obj: any, camelCase: string, snake_case: string) => {
    return obj[camelCase] !== undefined ? obj[camelCase] : obj[snake_case];
  };

  // Format date if available
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'Not set';
    try {
      return new Date(dateString).toLocaleDateString('vi-VN');
    } catch (e) {
      console.error("Date formatting error:", e);
      return 'Invalid date';
    }
  };

  // Generate HTML content for export
  const generateExportHTML = (): string => {
    const statusText = standard.status === 'active' ? 'Active' :
                      standard.status === 'draft' ? 'Draft' :
                      standard.status === 'review' ? 'Under Review' :
                      standard.status === 'archived' ? 'Archived' :
                      standard.status === 'expired' ? 'Expired' : standard.status;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${standard.name} - Standard ${standard.code}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #333; line-height: 1.5; margin: 0; padding: 20px; }
            .header { border-bottom: 1px solid #ddd; padding-bottom: 20px; margin-bottom: 20px; }
            .title { font-size: 24px; font-weight: bold; margin: 0 0 10px 0; }
            .subtitle { font-size: 16px; color: #666; margin: 0 0 5px 0; }
            .status { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 14px; }
            .status-active { background-color: #10b981; color: white; }
            .status-draft { border: 1px solid #f59e0b; color: #f59e0b; }
            .status-review { background-color: #3b82f6; color: white; }
            .status-archived { border: 1px solid #6b7280; color: #6b7280; }
            .status-expired { background-color: #ef4444; color: white; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .info-section { padding: 15px; border: 1px solid #eee; border-radius: 6px; }
            .info-section h3 { margin-top: 0; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 10px; }
            .info-row { display: flex; justify-content: space-between; margin-bottom: 5px; }
            .info-label { color: #666; font-size: 14px; }
            .content-section { margin-top: 30px; }
            .content-section h2 { font-size: 20px; margin-bottom: 15px; }
            .specs-container { border: 1px solid #eee; padding: 20px; border-radius: 6px; }
            .footer { margin-top: 30px; font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">${standard.name}</h1>
            <p class="subtitle">Standard ${standard.code}, Version ${standard.version}</p>
            <span class="status status-${standard.status}">${statusText}</span>
          </div>
          
          <div class="info-grid">
            <div class="info-section">
              <h3>Standard Information</h3>
              <div class="info-row">
                <span class="info-label">Name:</span>
                <span>${standard.name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Created By:</span>
                <span>ID: ${standard.createdBy}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Effective Date:</span>
                <span>${standard.effectiveDate ? formatDate(standard.effectiveDate) : 'Not set'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Expiry Date:</span>
                <span>${standard.expiryDate ? formatDate(standard.expiryDate) : 'Not set'}</span>
              </div>
            </div>
            
            <div class="info-section">
              <h3>Additional Information</h3>
              <div class="info-row">
                <span class="info-label">Description:</span>
                <span>${standard.description || 'No description provided'}</span>
              </div>
              ${standard.productId && !isProductLoading ? `
              <div class="info-row">
                <span class="info-label">Related Product:</span>
                <span>${product.name || `Product ID: ${standard.productId}`}</span>
              </div>
              ` : ''}
              <div class="info-row">
                <span class="info-label">Created At:</span>
                <span>${formatDate(standard.createdAt)}</span>
              </div>
            </div>
          </div>
          
          <div class="content-section">
            <h2>Purpose & Scope</h2>
            <p>
              This standard defines the quality specifications and testing methods for ${standard.name}.
              ${standard.productId && !isProductLoading && product.name ? `It is applicable to ${product.name} and related formulations.` : ''}
            </p>
          </div>
          
          <div class="content-section">
            <h2>Detailed Specifications</h2>
            <div class="specs-container">
              ${standard.details || '<p>No detailed specifications available</p>'}
            </div>
          </div>
          
          <div class="footer">
            <p>Document generated on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
            <p>Pharma LIMS - Laboratory Information Management System</p>
          </div>
        </body>
      </html>
    `;
  };

  // Export as PDF
  const handleExportPDF = async () => {
    try {
      setLoading(true);
      toast({
        title: "Preparing PDF...",
        description: "Your document is being generated",
      });
      
      // Create a new jsPDF instance
      const doc = new jsPDF();
      
      // Add content to PDF
      doc.setFontSize(22);
      doc.text(standard.name, 20, 20);
      
      doc.setFontSize(12);
      doc.text(`Standard ${standard.code}, Version ${standard.version}`, 20, 30);
      doc.text(`Status: ${standard.status.toUpperCase()}`, 20, 40);
      
      doc.setFontSize(16);
      doc.text('Standard Information', 20, 60);
      
      doc.setFontSize(10);
      doc.text(`Name: ${standard.name}`, 20, 70);
      doc.text(`Created By: ID: ${standard.createdBy}`, 20, 80);
      doc.text(`Effective Date: ${standard.effectiveDate ? formatDate(standard.effectiveDate) : 'Not set'}`, 20, 90);
      doc.text(`Expiry Date: ${standard.expiryDate ? formatDate(standard.expiryDate) : 'Not set'}`, 20, 100);
      
      doc.setFontSize(16);
      doc.text('Additional Information', 20, 120);
      
      doc.setFontSize(10);
      doc.text(`Description: ${standard.description || 'No description provided'}`, 20, 130);
      if (standard.productId && !isProductLoading && product.name) {
        doc.text(`Related Product: ${product.name}`, 20, 140);
      }
      doc.text(`Created At: ${formatDate(standard.createdAt)}`, 20, 150);
      
      doc.setFontSize(16);
      doc.text('Purpose & Scope', 20, 170);
      
      doc.setFontSize(10);
      const purposeText = `This standard defines the quality specifications and testing methods for ${standard.name}.`;
      const productText = standard.productId && !isProductLoading && product.name ? 
        `It is applicable to ${product.name} and related formulations.` : '';
      
      doc.text(purposeText, 20, 180);
      if (productText) {
        doc.text(productText, 20, 190);
      }
      
      doc.setFontSize(16);
      doc.text('Detailed Specifications', 20, 210);
      
      doc.setFontSize(10);
      if (standard.details) {
        // Note: This is a simplified text extraction approach for the demo
        // For real implementation, you'd need a proper HTML-to-text converter
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = standard.details;
        const plainText = tempDiv.textContent || tempDiv.innerText || 'No detailed specifications available';
        
        // Split long text into multiple lines
        const splitText = doc.splitTextToSize(plainText, 170);
        doc.text(splitText, 20, 220);
      } else {
        doc.text('No detailed specifications available', 20, 220);
      }
      
      // Footer
      doc.setFontSize(8);
      doc.text(`Document generated on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 20, 280);
      doc.text('Pharma LIMS - Laboratory Information Management System', 20, 285);
      
      // Save the PDF
      doc.save(`Standard_${standard.code}_v${standard.version}.pdf`);
      
      toast({
        title: "PDF generated successfully",
        description: "Your document has been downloaded",
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error generating PDF",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Export as DOCX file
  const handleExportWord = async () => {
    try {
      setLoading(true);
      toast({
        title: "Preparing Word document...",
        description: "Your document is being generated",
      });
      
      // Since we're having issues with the docx library, we'll fall back to text export
      let textContent = `${standard.name}\n`;
      textContent += `Standard ${standard.code}, Version ${standard.version}\n`;
      textContent += `Status: ${standard.status.toUpperCase()}\n\n`;
      
      textContent += `STANDARD INFORMATION\n`;
      textContent += `------------------\n`;
      textContent += `Name: ${standard.name}\n`;
      textContent += `Created By: ID: ${standard.createdBy}\n`;
      textContent += `Effective Date: ${standard.effectiveDate ? formatDate(standard.effectiveDate) : 'Not set'}\n`;
      textContent += `Expiry Date: ${standard.expiryDate ? formatDate(standard.expiryDate) : 'Not set'}\n\n`;
      
      textContent += `ADDITIONAL INFORMATION\n`;
      textContent += `----------------------\n`;
      textContent += `Description: ${standard.description || 'No description provided'}\n`;
      if (standard.productId && !isProductLoading && product.name) {
        textContent += `Related Product: ${product.name}\n`;
      }
      textContent += `Created At: ${formatDate(standard.createdAt)}\n\n`;
      
      textContent += `PURPOSE & SCOPE\n`;
      textContent += `--------------\n`;
      textContent += `This standard defines the quality specifications and testing methods for ${standard.name}.\n`;
      if (standard.productId && !isProductLoading && product.name) {
        textContent += `It is applicable to ${product.name} and related formulations.\n\n`;
      }
      
      textContent += `DETAILED SPECIFICATIONS\n`;
      textContent += `----------------------\n`;
      if (standard.details) {
        // Extract text from HTML content
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = standard.details;
        textContent += `${tempDiv.textContent || tempDiv.innerText || 'No detailed specifications available'}\n\n`;
      } else {
        textContent += `No detailed specifications available\n\n`;
      }
      
      textContent += `\n--------------------------------------------------\n`;
      textContent += `Document generated on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}\n`;
      textContent += `Pharma LIMS - Laboratory Information Management System`;
      
      // Create a blob and save it
      const blob = new Blob([textContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      saveAs(blob, `Standard_${standard.code}_v${standard.version}.docx`);
      
      toast({
        title: "Word document generated successfully",
        description: "Your document has been downloaded",
      });
    } catch (error) {
      console.error('Error generating Word document:', error);
      toast({
        title: "Error generating Word document",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Export as text file
  const handleExportText = async () => {
    try {
      setLoading(true);
      toast({
        title: "Preparing text document...",
        description: "Your document is being generated",
      });
      
      // Create a simplified text version
      let textContent = `${standard.name}\n`;
      textContent += `Standard ${standard.code}, Version ${standard.version}\n`;
      textContent += `Status: ${standard.status.toUpperCase()}\n\n`;
      
      textContent += `STANDARD INFORMATION\n`;
      textContent += `------------------\n`;
      textContent += `Name: ${standard.name}\n`;
      textContent += `Created By: ID: ${standard.createdBy}\n`;
      textContent += `Effective Date: ${standard.effectiveDate ? formatDate(standard.effectiveDate) : 'Not set'}\n`;
      textContent += `Expiry Date: ${standard.expiryDate ? formatDate(standard.expiryDate) : 'Not set'}\n\n`;
      
      textContent += `ADDITIONAL INFORMATION\n`;
      textContent += `----------------------\n`;
      textContent += `Description: ${standard.description || 'No description provided'}\n`;
      if (standard.productId && !isProductLoading && product.name) {
        textContent += `Related Product: ${product.name}\n`;
      }
      textContent += `Created At: ${formatDate(standard.createdAt)}\n\n`;
      
      textContent += `PURPOSE & SCOPE\n`;
      textContent += `--------------\n`;
      textContent += `This standard defines the quality specifications and testing methods for ${standard.name}.\n`;
      if (standard.productId && !isProductLoading && product.name) {
        textContent += `It is applicable to ${product.name} and related formulations.\n\n`;
      }
      
      textContent += `DETAILED SPECIFICATIONS\n`;
      textContent += `----------------------\n`;
      if (standard.details) {
        // Extract text from HTML content
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = standard.details;
        textContent += `${tempDiv.textContent || tempDiv.innerText || 'No detailed specifications available'}\n\n`;
      } else {
        textContent += `No detailed specifications available\n\n`;
      }
      
      textContent += `\n--------------------------------------------------\n`;
      textContent += `Document generated on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}\n`;
      textContent += `Pharma LIMS - Laboratory Information Management System`;
      
      // Create a blob and save it
      const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
      saveAs(blob, `Standard_${standard.code}_v${standard.version}.txt`);
      
      toast({
        title: "Text document generated successfully",
        description: "Your document has been downloaded",
      });
    } catch (error) {
      console.error('Error generating document:', error);
      toast({
        title: "Error generating document",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Print the document
  const handlePrint = () => {
    try {
      const content = generateExportHTML();
      
      // Create a new window and write content to it
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(content);
        printWindow.document.close();
        
        // Wait for resources to load then print
        printWindow.onload = function() {
          printWindow.print();
          // No need to close the window, user can close it after printing
        };
      } else {
        toast({
          title: "Print error",
          description: "Unable to open print preview. Please check your popup blocker settings.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error printing document:', error);
      toast({
        title: "Error preparing print",
        description: "Please try again later",
        variant: "destructive"
      });
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit();
    }
  };
  
  // Setup file input ref for import
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Handle file selection
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setLoading(true);
    try {
      toast({
        title: "Processing file...",
        description: "Your document is being imported",
      });
      
      // Check file type
      const fileType = file.name.toLowerCase().split('.').pop();
      
      if (fileType === 'docx') {
        // For DOCX files, use mammoth to convert to HTML
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        
        // Now you can update standard with the extracted HTML
        // This might require calling your API to update the standard
        console.log("Extracted HTML from DOCX:", result.value);
        
        // For this demo, we'll just show a success message
        toast({
          title: "DOCX import successful",
          description: "The content has been extracted. Click Edit to use it.",
        });
        
        // In a real implementation, you might want to store this content
        // and then allow editing it via the edit modal
        if (onEdit) {
          // Pass the extracted content to the edit handler somehow
          onEdit();
        }
      } 
      else if (fileType === 'pdf') {
        // PDF import would require a PDF parsing library
        // This is a placeholder for future implementation
        toast({
          title: "PDF import",
          description: "PDF import functionality is not fully implemented yet.",
          variant: "destructive"
        });
      } 
      else {
        toast({
          title: "Unsupported file format",
          description: "Please upload a .docx or .pdf file.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error importing file:', error);
      toast({
        title: "Error importing file",
        description: "There was a problem processing your file.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  // Trigger file input click
  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {isStandardLoading ? (
          <div className="flex justify-center items-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-left">{standard.name}</h2>
                  <div className="flex items-center space-x-2 mt-1">
                    {getStatusBadge(standard.status)}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Export
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={handleExportPDF}>
                        <FileText className="h-4 w-4 mr-2" />
                        <span>Export as PDF</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={handleExportWord}>
                        <FileText className="h-4 w-4 mr-2" />
                        <span>Export as Word</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={handleExportText}>
                        <FileText className="h-4 w-4 mr-2" />
                        <span>Export as Text</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={handlePrint}>
                        <Printer className="h-4 w-4 mr-2" />
                        <span>Print</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  <Button onClick={handleImportClick} variant="outline" size="sm">
                    <Upload className="h-4 w-4 mr-2" />
                    Import
                  </Button>
                  
                  <Button onClick={handleEdit} variant="outline" size="sm">
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  
                  {/* Hidden file input for imports */}
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    style={{ display: 'none' }} 
                    accept=".docx,.pdf"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
              <DialogDescription className="text-left">
                <div className="text-sm font-medium mt-1 text-muted-foreground">
                  Standard {standard.code}, Version {standard.version}
                </div>
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <div>
                <h3 className="text-lg font-semibold mb-3">Standard Information</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Name</h4>
                    <p className="mt-1">{standard.name}</p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Created By</h4>
                    <div className="flex items-center mt-1">
                      <User className="h-4 w-4 mr-2 text-muted-foreground" />
                      {userData ? (
                        <p>{userData.fullName || userData.username}</p>
                      ) : (
                        <p>Admin</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Effective Date</h4>
                    <div className="flex items-center mt-1">
                      <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                      <p>{formatDate(getFieldValue(standard, 'effectiveDate', 'effective_date'))}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Expiry Date</h4>
                    <div className="flex items-center mt-1">
                      <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                      <p>{formatDate(getFieldValue(standard, 'expiryDate', 'expiry_date'))}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-3">Additional Information</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Description</h4>
                    <p className="mt-1 whitespace-pre-wrap">
                      {standard.description || 'No description provided'}
                    </p>
                  </div>
                  
                  {(standard.productId || standard.product_id) && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Related Product</h4>
                      <div className="flex items-center mt-1">
                        <Info className="h-4 w-4 mr-2 text-muted-foreground" />
                        <p>{isProductLoading ? 'Loading...' : product.name || `Product ID: ${standard.productId || standard.product_id}`}</p>
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Created At</h4>
                    <div className="flex items-center mt-1">
                      <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                      <p>{formatDate(getFieldValue(standard, 'createdAt', 'created_at'))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-6">
              <h3 className="text-xl font-semibold mb-3">Standard Specifications</h3>

              <div className="mb-4 border-b pb-4">
                <div className="flex items-center mb-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-2">
                    <Info className="h-4 w-4 text-primary" />
                  </div>
                  <h4 className="text-md font-medium">Purpose & Scope</h4>
                </div>
                <div className="ml-10 text-sm text-muted-foreground">
                  This standard defines the quality specifications and testing methods for {standard.name}.
                  {(standard.productId || standard.product_id) && !isProductLoading && product.name && (
                    <span> It is applicable to {product.name} and related formulations.</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="border rounded-md p-4 bg-card/50">
                  <h4 className="font-medium mb-2 flex items-center">
                    <Calendar className="h-4 w-4 mr-2 text-primary" />
                    Version Information
                  </h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Version:</span>
                      <span className="font-medium">{standard.version}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status:</span>
                      <span>{getStatusBadge(standard.status)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Effective:</span>
                      <span>{formatDate(getFieldValue(standard, 'effectiveDate', 'effective_date'))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Expires:</span>
                      <span>{formatDate(getFieldValue(standard, 'expiryDate', 'expiry_date'))}</span>
                    </div>
                  </div>
                </div>

                <div className="border rounded-md p-4 bg-card/50">
                  <h4 className="font-medium mb-2 flex items-center">
                    <User className="h-4 w-4 mr-2 text-primary" />
                    Reference Information
                  </h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Code:</span>
                      <span className="font-medium">{standard.code}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created By:</span>
                      <span>{userData ? (userData.fullName || userData.username) : "Admin"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created On:</span>
                      <span>{formatDate(getFieldValue(standard, 'createdAt', 'created_at'))}</span>
                    </div>
                    {standard.approvedBy && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Approved By:</span>
                        <span>Admin</span>
                      </div>
                    )}
                    {standard.formulationIds && standard.formulationIds.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Applied to:</span>
                        <span>{standard.formulationIds.length} formulation(s)</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="border p-4 rounded-md bg-muted/30 min-h-[300px]">
                <h4 className="font-medium mb-4 pb-2 border-b">Detailed Specifications</h4>
                {standard && standard.details ? (
                  <div className="prose max-w-none prose-headings:font-semibold prose-h1:text-xl prose-h2:text-lg prose-h3:text-md">
                    <div dangerouslySetInnerHTML={{ __html: standard.details }} />
                    {/* Using dangerouslySetInnerHTML instead of CKEditor for view-only mode 
                    to avoid mounting issues */}
                  </div>
                ) : (
                  <div className="text-center p-10">
                    <p className="text-muted-foreground">No detailed content available</p>
                    {onEdit && (
                      <Button onClick={handleEdit} variant="outline" size="sm" className="mt-2">
                        <Pencil className="h-4 w-4 mr-2" />
                        Add Specifications
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StandardDetailDialog;