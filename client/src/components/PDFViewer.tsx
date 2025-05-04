import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';

// Đặt đường dẫn worker cho PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

interface PDFViewerProps {
  filePath?: string;
  fileUrl?: string;
  fileBlob?: Blob;
  onDownload?: () => void;
  hideControls?: boolean;
}

export function PDFViewer({ filePath, fileUrl, fileBlob, onDownload, hideControls = false }: PDFViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1.0);

  // Hàm để tải và hiển thị PDF
  useEffect(() => {
    let source: string | Uint8Array | ArrayBuffer | undefined;
    let isMounted = true;

    const loadPDF = async () => {
      try {
        setLoading(true);
        
        // Xác định nguồn dữ liệu của PDF
        if (fileUrl) {
          source = fileUrl;
        } else if (fileBlob) {
          const arrayBuffer = await fileBlob.arrayBuffer();
          source = new Uint8Array(arrayBuffer);
        } else if (filePath) {
          const response = await fetch(filePath);
          const arrayBuffer = await response.arrayBuffer();
          source = new Uint8Array(arrayBuffer);
        } else {
          throw new Error('Không có nguồn PDF được cung cấp');
        }

        // Tải tài liệu PDF
        const loadingTask = pdfjsLib.getDocument(source);
        const pdfDoc = await loadingTask.promise;
        
        if (isMounted) {
          setPdf(pdfDoc);
          setTotalPages(pdfDoc.numPages);
          setPageNum(1);
          setError(null);
        }
      } catch (err: any) {
        console.error('Error loading PDF:', err);
        if (isMounted) {
          setError(err.message || 'Không thể tải tài liệu PDF');
          setLoading(false);
        }
      }
    };

    loadPDF();

    return () => {
      isMounted = false;
      // Cleanup
      if (pdf) {
        pdf.destroy();
      }
    };
  }, [fileUrl, fileBlob, filePath]);

  // Hiển thị trang PDF
  useEffect(() => {
    if (!pdf || !canvasRef.current) return;

    const renderPage = async () => {
      try {
        setLoading(true);
        const page = await pdf.getPage(pageNum);
        
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        
        if (!context) {
          throw new Error('Canvas context không khả dụng');
        }
        
        const viewport = page.getViewport({ scale });
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };
        
        await page.render(renderContext).promise;
        setLoading(false);
      } catch (err: any) {
        console.error('Error rendering PDF page:', err);
        setError(err.message || 'Không thể hiển thị trang PDF');
        setLoading(false);
      }
    };

    renderPage();
  }, [pdf, pageNum, scale]);

  // Điều hướng trang
  const goToPrevPage = () => {
    if (pageNum > 1) {
      setPageNum(prevPageNum => prevPageNum - 1);
    }
  };

  const goToNextPage = () => {
    if (pageNum < totalPages) {
      setPageNum(prevPageNum => prevPageNum + 1);
    }
  };

  // Điều chỉnh zoom
  const zoomIn = () => setScale(prevScale => Math.min(prevScale + 0.2, 3.0));
  const zoomOut = () => setScale(prevScale => Math.max(prevScale - 0.2, 0.5));

  return (
    <div className="pdf-viewer w-full">
      {!hideControls && (
        <div className="flex items-center justify-between mb-2 p-2 bg-muted/20 rounded-md">
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={goToPrevPage} 
              disabled={pageNum <= 1 || loading}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            <span className="text-sm">
              Trang {pageNum} / {totalPages}
            </span>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={goToNextPage} 
              disabled={pageNum >= totalPages || loading}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={zoomOut} 
              disabled={scale <= 0.5 || loading}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            
            <span className="text-sm">{Math.round(scale * 100)}%</span>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={zoomIn} 
              disabled={scale >= 3.0 || loading}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            
            {onDownload && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onDownload} 
                className="ml-2"
              >
                <Download className="h-4 w-4 mr-1" />
                Tải xuống
              </Button>
            )}
          </div>
        </div>
      )}
      
      <div className="pdf-container overflow-auto border rounded-md relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="text-center">
              <svg className="animate-spin h-8 w-8 text-primary mx-auto mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p>Đang tải tài liệu...</p>
            </div>
          </div>
        )}
        
        {error && (
          <div className="flex items-center justify-center p-8 text-center text-destructive">
            <div>
              <p className="font-semibold">Lỗi khi tải tài liệu</p>
              <p className="text-sm">{error}</p>
              {onDownload && (
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={onDownload}
                  className="mt-4"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Tải xuống để xem
                </Button>
              )}
            </div>
          </div>
        )}
        
        <canvas ref={canvasRef} className="mx-auto" />
      </div>
    </div>
  );
}

export default PDFViewer;