import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  ArrowLeft, QrCode, Download, Copy, Edit, Trash, 
  AlertTriangle, Beaker, Bookmark, Microscope, FlaskConical, TestTube, User
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import { formatDistanceToNow, format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { AuditTrail } from '@/components/inventory/AuditTrail';

type InventoryItemDetailParams = {
  id: string;
};

type InventoryItem = {
  id: number;
  code: string;
  name: string;
  type: string;
  status: string;
  createdAt: string;
  createdBy: number;
  details?: any;
};

export default function InventoryItemDetailPage() {
  const [_, navigate] = useLocation();
  const { id } = useParams<InventoryItemDetailParams>();
  const { toast } = useToast();
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  
  // Fetch item details
  const { data: item, isLoading, isError } = useQuery({
    queryKey: [`/api/inventory/${id}`],
    queryFn: async () => {
      const response = await fetch(`/api/inventory/${id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch inventory item details');
      }
      return response.json();
    }
  });

  // Fetch user's assigned inventory sections
  const { data: accessCheck = { hasAccess: false, isAdmin: false } } = useQuery({
    queryKey: [`/api/inventory/access/${item?.type}`],
    queryFn: async () => {
      if (!item?.type) return { hasAccess: false, isAdmin: false };
      
      const response = await fetch(`/api/inventory/access/${item.type}`);
      if (!response.ok) {
        return { hasAccess: false, isAdmin: false };
      }
      return response.json();
    },
    enabled: !!item?.type
  });

  // Get type-specific icon
  const getTypeIcon = () => {
    switch (item?.type) {
      case 'chemical':
        return <Beaker className="h-5 w-5 mr-2" />;
      case 'equipment':
        return <Microscope className="h-5 w-5 mr-2" />;
      case 'reference':
        return <Bookmark className="h-5 w-5 mr-2" />;
      case 'solution':
        return <FlaskConical className="h-5 w-5 mr-2" />;
      case 'reagent':
        return <TestTube className="h-5 w-5 mr-2" />;
      default:
        return null;
    }
  };

  // Get Vietnamese type name
  const getTypeVietnameseName = () => {
    switch (item?.type) {
      case 'chemical':
        return 'Hóa chất';
      case 'equipment':
        return 'Thiết bị';
      case 'reference':
        return 'Chất đối chiếu';
      case 'solution':
        return 'Dung dịch chuẩn';
      case 'reagent':
        return 'Thuốc thử pha sẵn';
      default:
        return 'Không xác định';
    }
  };

  // Handle QR code generation
  const handleGenerateQR = async () => {
    try {
      const response = await fetch(`/api/qrcode/${item.type}/${item.id}`);
      if (!response.ok) {
        throw new Error('Failed to generate QR code');
      }
      
      const data = await response.json();
      setQrCodeUrl(`${window.location.origin}/inventory/${data.type}/${data.id}`);
      setShowQRCode(true);
    } catch (error) {
      toast({
        title: 'Lỗi',
        description: 'Không thể tạo mã QR. Vui lòng thử lại sau.',
        variant: 'destructive',
      });
    }
  };

  // Handle printing QR code
  const handlePrintQR = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      // Get the SVG element
      const svgElement = document.getElementById('qr-code')?.querySelector('svg');
      let svgData = '';
      
      if (svgElement) {
        const serializer = new XMLSerializer();
        svgData = serializer.serializeToString(svgElement);
        
        // Convert SVG to data URL
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        
        // Write the HTML to the new window
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>In mã QR - ${item?.code}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 20px;
                text-align: center;
              }
              .qr-container {
                margin: 20px auto;
                width: 200px;
              }
              .item-info {
                margin-top: 10px;
                font-size: 14px;
              }
            </style>
          </head>
          <body>
            <div class="qr-container">
              <img src="${svgUrl}" width="200" height="200" />
              <div class="item-info">
                <p><strong>${item?.code}</strong> - ${item?.name}</p>
                <p>${getTypeVietnameseName()}</p>
              </div>
            </div>
          </body>
          </html>
        `);
        
        printWindow.document.close();
        
        // Give time for the image to load, then print
        printWindow.onload = () => {
          printWindow.print();
          URL.revokeObjectURL(svgUrl);
        };
      } else {
        // Fallback if SVG element not found
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>In mã QR - ${item?.code}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 20px;
                text-align: center;
              }
            </style>
          </head>
          <body>
            <h2>Không thể tạo mã QR để in</h2>
            <p>Vui lòng tạo lại mã QR và thử lại</p>
          </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  // Handle copy QR code URL
  const handleCopyUrl = () => {
    navigator.clipboard.writeText(qrCodeUrl);
    toast({
      title: 'Đã sao chép',
      description: 'Đường dẫn QR code đã được sao chép vào clipboard',
    });
  };

  const handleGoBack = () => {
    navigate('/inventory');
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p>Đang tải dữ liệu...</p>
      </div>
    );
  }

  // Error state
  if (isError || !item) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <AlertTriangle className="h-10 w-10 text-destructive mb-4" />
        <p className="text-destructive font-medium mb-2">Không thể tải thông tin vật tư</p>
        <p className="text-muted-foreground mb-4">Vật tư không tồn tại hoặc đã bị xóa</p>
        <Button variant="outline" onClick={handleGoBack}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Quay lại danh sách
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <Button variant="outline" onClick={handleGoBack}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Quay lại
        </Button>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleGenerateQR}>
            <QrCode className="h-4 w-4 mr-2" /> Tạo mã QR
          </Button>
          
          {(accessCheck.hasAccess || accessCheck.isAdmin) && (
            <Button variant="default">
              <Edit className="h-4 w-4 mr-2" /> Chỉnh sửa
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center">
                    {getTypeIcon()}
                    <CardTitle className="text-xl">{item.name}</CardTitle>
                  </div>
                  <CardDescription className="mt-1">
                    <span className="font-medium">{item.code}</span> • {getTypeVietnameseName()}
                  </CardDescription>
                </div>
                <Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
                  {item.status === 'active' ? 'Đang hoạt động' : 'Không hoạt động'}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent>
              <Tabs defaultValue="general">
                <TabsList className="mb-4">
                  <TabsTrigger value="general">Thông tin chung</TabsTrigger>
                  <TabsTrigger value="details">Thông tin chi tiết</TabsTrigger>
                  <TabsTrigger value="history">Lịch sử sử dụng</TabsTrigger>
                </TabsList>
                
                <TabsContent value="general">
                  <Table>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">Mã</TableCell>
                        <TableCell>{item.code}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Tên</TableCell>
                        <TableCell>{item.name}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Loại</TableCell>
                        <TableCell>{getTypeVietnameseName()}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Trạng thái</TableCell>
                        <TableCell>
                          <Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
                            {item.status === 'active' ? 'Đang hoạt động' : 'Không hoạt động'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Ngày tạo</TableCell>
                        <TableCell>
                          {item.createdAt ? format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm') : 'Không xác định'}
                        </TableCell>
                      </TableRow>
                      {item.details?.openDate && (
                        <TableRow>
                          <TableCell className="font-medium">Ngày mở</TableCell>
                          <TableCell>
                            {format(new Date(item.details.openDate), 'dd/MM/yyyy HH:mm')}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TabsContent>
                
                <TabsContent value="details">
                  {item.details ? (
                    <Table>
                      <TableBody>
                        {Object.entries(item.details).map(([key, value]: [string, any]) => {
                          // Skip internal fields and nulls
                          if (['id', 'inventoryItemId'].includes(key) || value === null) return null;
                          
                          // Format date values
                          if (key.includes('Date') && value) {
                            value = format(new Date(value), 'dd/MM/yyyy');
                          }
                          
                          return (
                            <TableRow key={key}>
                              <TableCell className="font-medium">
                                {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}
                              </TableCell>
                              <TableCell>
                                {value?.toString() || '-'}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">
                      Không có thông tin chi tiết
                    </p>
                  )}
                </TabsContent>
                
                <TabsContent value="history">
                  <AuditTrail itemId={item.id} itemType={getTypeVietnameseName()} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
        
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Thông tin QR</CardTitle>
              <CardDescription>
                Quét mã QR để xem thông tin chi tiết về vật tư
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              {showQRCode ? (
                <div className="text-center" id="qr-code">
                  <QRCodeSVG value={qrCodeUrl} size={200} />
                  <p className="mt-2 text-sm text-muted-foreground">{item.code}</p>
                </div>
              ) : (
                <div className="text-center">
                  <Button variant="outline" onClick={handleGenerateQR}>
                    <QrCode className="h-4 w-4 mr-2" /> Tạo mã QR
                  </Button>
                </div>
              )}
            </CardContent>
            {showQRCode && (
              <CardFooter className="flex justify-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrintQR}>
                  <Download className="h-4 w-4 mr-1" /> In
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopyUrl}>
                  <Copy className="h-4 w-4 mr-1" /> Sao chép
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}