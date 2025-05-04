import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Beaker, 
  Microscope, 
  Bookmark, 
  Edit, 
  Trash2, 
  Calendar, 
  AlertTriangle, 
  Building, 
  Barcode, 
  Hash, 
  Thermometer,
  Scale, 
  Droplets, 
  Tag, 
  MapPin,
  BarChart, 
  Activity,
  ClipboardCheck,
  Box
} from 'lucide-react';

interface InventoryItemDetailsProps {
  item: any;
  onClose: () => void;
  onEdit: () => void;
}

const InventoryItemDetails: React.FC<InventoryItemDetailsProps> = ({ 
  item, 
  onClose,
  onEdit 
}) => {
  const { toast } = useToast();
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('general');

  const handleDelete = async () => {
    try {
      await apiRequest({
        method: 'DELETE', 
        url: `/api/inventory/${item.id}`
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chemicals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/equipment'] });
      queryClient.invalidateQueries({ queryKey: ['/api/standards/reference'] });
      
      toast({
        title: 'Xóa thành công',
        description: `Đã xóa mục '${item.name}' khỏi kho`,
      });
      
      onClose();
    } catch (error) {
      console.error('Error deleting inventory item:', error);
      toast({
        title: 'Lỗi',
        description: 'Đã xảy ra lỗi khi xóa. Vui lòng thử lại.',
        variant: 'destructive',
      });
    }
  };

  // Type icon component
  const TypeIcon = ({ type }: { type: string }) => {
    switch (type.toLowerCase()) {
      case 'chemical':
        return <Beaker className="h-5 w-5" />;
      case 'equipment':
        return <Microscope className="h-5 w-5" />;
      case 'standard':
        return <Bookmark className="h-5 w-5" />;
      default:
        return <Box className="h-5 w-5" />;
    }
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    const getStatusProps = () => {
      switch (status.toLowerCase()) {
        case 'active':
          return { variant: 'success' as const, label: 'Hoạt động' };
        case 'inactive':
          return { variant: 'outline' as const, label: 'Không hoạt động' };
        case 'low':
          return { variant: 'warning' as const, label: 'Sắp hết' };
        case 'expired':
          return { variant: 'destructive' as const, label: 'Hết hạn' };
        default:
          return { variant: 'secondary' as const, label: status };
      }
    };

    const { variant, label } = getStatusProps();
    return <Badge variant={variant}>{label}</Badge>;
  };

  // Format dates helper
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'dd/MM/yyyy', { locale: vi });
    } catch (error) {
      return 'Ngày không hợp lệ';
    }
  };

  // Get translated type name
  const getTypeName = (type: string) => {
    switch (type.toLowerCase()) {
      case 'chemical':
        return 'Hóa chất';
      case 'equipment':
        return 'Thiết bị';
      case 'standard':
        return 'Tiêu chuẩn đối chiếu';
      default:
        return type;
    }
  };

  const details = item.details || {};

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TypeIcon type={item.type} />
              <DialogTitle className="text-xl">{item.name}</DialogTitle>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <div className="text-sm text-muted-foreground flex items-center gap-1">
            <Tag className="h-3 w-3" />
            <span>Mã: {item.code}</span>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general">Thông tin chung</TabsTrigger>
            <TabsTrigger value="details">Thông tin chi tiết</TabsTrigger>
            <TabsTrigger value="history">Lịch sử</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="font-medium text-sm">Loại</h3>
                <div className="flex items-center gap-2">
                  <TypeIcon type={item.type} />
                  <span>{getTypeName(item.type)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-medium text-sm">Trạng thái</h3>
                <StatusBadge status={item.status} />
              </div>

              <div className="space-y-2">
                <h3 className="font-medium text-sm">Mã</h3>
                <div className="flex items-center gap-2">
                  <Barcode className="h-4 w-4 text-muted-foreground" />
                  <span>{item.code}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-medium text-sm">Thời gian tạo</h3>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDate(item.createdAt)}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Common details */}
            <div className="space-y-4">
              <h3 className="font-medium">Thông tin cơ bản</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-sm text-muted-foreground">Nhà sản xuất</h4>
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span>{details.manufacturer || 'N/A'}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm text-muted-foreground">Số lô</h4>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <span>{details.lotNumber || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="details" className="space-y-4">
            {/* Specific details based on type */}
            {item.type === 'chemical' && (
              <>
                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin hóa chất</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Số CAS</h4>
                      <span>{details.casNumber || 'N/A'}</span>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Điều kiện bảo quản</h4>
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-muted-foreground" />
                        <span>{details.storageCondition || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin số lượng</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Lượng ban đầu</h4>
                      <div className="flex items-center gap-2">
                        <Scale className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {details.initialQuantity
                            ? `${details.initialQuantity} ${details.unit || ''}`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Lượng hiện tại</h4>
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {details.currentQuantity
                            ? `${details.currentQuantity} ${details.unit || ''}`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Lượng tối thiểu</h4>
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {details.minQuantity
                            ? `${details.minQuantity} ${details.unit || ''}`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin thời gian</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Ngày sản xuất</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.mfgDate)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Ngày hết hạn</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.expDate)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Ngày mở</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.openDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {item.type === 'equipment' && (
              <>
                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin thiết bị</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Model</h4>
                      <span>{details.model || 'N/A'}</span>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Số seri</h4>
                      <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4 text-muted-foreground" />
                        <span>{details.serialNumber || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Vị trí</h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{details.location || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin hiệu chuẩn</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Tần suất hiệu chuẩn</h4>
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {details.calibrationFrequency
                            ? `${details.calibrationFrequency} tháng`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Hiệu chuẩn gần nhất</h4>
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.lastCalibrationDate)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Hiệu chuẩn tiếp theo</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.nextCalibrationDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {item.type === 'standard' && (
              <>
                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin tiêu chuẩn đối chiếu</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Số CAS</h4>
                      <span>{details.casNumber || 'N/A'}</span>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Độ tinh khiết</h4>
                      <div className="flex items-center gap-2">
                        <BarChart className="h-4 w-4 text-muted-foreground" />
                        <span>{details.purity ? `${details.purity}%` : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin bảo quản</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Điều kiện bảo quản</h4>
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-muted-foreground" />
                        <span>{details.storageCondition || 'N/A'}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Số lượng</h4>
                      <div className="flex items-center gap-2">
                        <Scale className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {details.quantity
                            ? `${details.quantity} ${details.unit || ''}`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Thông tin thời gian</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Ngày sản xuất</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.mfgDate)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-sm text-muted-foreground">Ngày hết hạn</h4>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDate(details.expDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </TabsContent>
          
          <TabsContent value="history" className="space-y-4">
            <div className="p-4 border rounded-md">
              <div className="flex items-center justify-center">
                <p className="text-muted-foreground">Chức năng theo dõi lịch sử sẽ sớm được thêm vào</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex justify-between items-center gap-2">
          <Button 
            variant="destructive" 
            size="sm"
            onClick={() => setIsConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Xóa
          </Button>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            <Button onClick={onEdit}>
              <Edit className="h-4 w-4 mr-2" />
              Chỉnh sửa
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>

      {/* Confirmation dialog */}
      {isConfirmOpen && (
        <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Xác nhận xóa</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p>Bạn có chắc chắn muốn xóa mục <span className="font-medium">{item.name}</span> khỏi kho?</p>
              <p className="text-sm text-muted-foreground mt-2">Hành động này không thể hoàn tác.</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsConfirmOpen(false)}>
                Hủy
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Xác nhận xóa
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
};

export default InventoryItemDetails;