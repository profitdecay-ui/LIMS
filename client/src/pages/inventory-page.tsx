import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from 'wouter';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Search, Beaker, Bookmark, Microscope, Clock, AlertTriangle, 
  BarChart3, FlaskConical, TestTube, Archive, Edit, Plus, User
} from 'lucide-react';
import InventoryItemModal from '@/components/inventory/InventoryItemModal';
import InventoryItemDetails from '@/components/inventory/InventoryItemDetails';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MainLayout } from '@/components/layout';

// Define inventory item types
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

// Define manager mapping type
type SectionManager = {
  section: string;
  userId: number;
  fullName: string;
};

export default function InventoryPage() {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sectionManagers, setSectionManagers] = useState<Record<string, string>>({
    chemical: 'Chưa phân công',
    reference: 'Chưa phân công',
    equipment: 'Chưa phân công',
    solution: 'Chưa phân công',
    reagent: 'Chưa phân công'
  });

  // Fetch all inventory items
  const { data: inventoryItems = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['/api/inventory'],
    queryFn: async () => {
      const response = await fetch('/api/inventory');
      if (!response.ok) {
        throw new Error('Failed to fetch inventory items');
      }
      return response.json();
    }
  });
  
  // Fetch all inventory assignments
  const { data: assignments = {} } = useQuery({
    queryKey: ['inventory-assignments'],
    queryFn: async () => {
      const response = await fetch('/api/inventory/assignments/all');
      if (!response.ok) {
        return {};
      }
      return response.json();
    }
  });
  
  // Fetch all users
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await fetch('/api/users');
      if (!response.ok) {
        return [];
      }
      return response.json();
    }
  });
  
  // Update section managers when data is loaded
  useEffect(() => {
    if (!assignments || !users || !users.length) return;
    
    const managers: Record<string, string> = {
      chemical: 'Chưa phân công',
      reference: 'Chưa phân công',
      equipment: 'Chưa phân công',
      solution: 'Chưa phân công',
      reagent: 'Chưa phân công'
    };
    
    // Process assignments and users to find managers
    if (typeof assignments === 'object' && Object.keys(assignments).length > 0) {
      Object.entries(assignments).forEach(([userId, sections]) => {
        const user = users.find((u: any) => u.id === parseInt(userId, 10));
        if (user && Array.isArray(sections)) {
          // Only consider users from kiemnghiem team for inventory managers
          if (user.team === 'kiemnghiem' || user.role === 'admin') {
            sections.forEach((section: string) => {
              if (managers[section]) {
                managers[section] = user.fullName || user.username;
              }
            });
          }
        }
      });
    }
    
    setSectionManagers(managers);
  }, [assignments, users]);

  // Handle item selection for viewing details
  const handleItemClick = (item: InventoryItem) => {
    // Use setSelectedItem instead of direct location change to avoid infinite loop
    setSelectedItem(item);
  };

  // Open modal for editing an existing item
  const handleEditItem = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <BarChart3 className="h-10 w-10 mx-auto mb-4 animate-pulse" />
          <p>Đang tải dữ liệu kho...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-destructive">
          <AlertTriangle className="h-10 w-10 mx-auto mb-4" />
          <p>Không thể tải dữ liệu kho. Vui lòng thử lại sau.</p>
          <Button onClick={() => refetch()} className="mt-4">Thử lại</Button>
        </div>
      </div>
    );
  }

  return (
    <MainLayout title="Quản lý kho kiểm nghiệm">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Quản lý kho kiểm nghiệm</h1>
            <p className="text-muted-foreground">Quản lý hóa chất, thiết bị, chất đối chiếu, dung dịch chuẩn và thuốc thử pha sẵn</p>
          </div>
          <Link href="/inventory/manage-users">
            <Button variant="outline" className="mt-3 md:mt-0">
              Quản lý người phụ trách
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Hóa chất</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {inventoryItems.filter((item: InventoryItem) => item.type === 'chemical').length}
              </div>
              <p className="text-xs text-muted-foreground">
                <Beaker className="h-3 w-3 inline mr-1" /> Tổng hóa chất
              </p>
            </CardContent>
          </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Thiết bị</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventoryItems.filter((item: InventoryItem) => item.type === 'equipment').length}
            </div>
            <p className="text-xs text-muted-foreground">
              <Microscope className="h-3 w-3 inline mr-1" /> Tổng thiết bị
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Chất đối chiếu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventoryItems.filter((item: InventoryItem) => item.type === 'reference').length}
            </div>
            <p className="text-xs text-muted-foreground">
              <Bookmark className="h-3 w-3 inline mr-1" /> Tổng chất đối chiếu
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Dung dịch chuẩn</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventoryItems.filter((item: InventoryItem) => item.type === 'solution').length}
            </div>
            <p className="text-xs text-muted-foreground">
              <FlaskConical className="h-3 w-3 inline mr-1" /> Tổng dung dịch
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Thuốc thử pha sẵn</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventoryItems.filter((item: InventoryItem) => item.type === 'reagent').length}
            </div>
            <p className="text-xs text-muted-foreground">
              <TestTube className="h-3 w-3 inline mr-1" /> Tổng thuốc thử
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Link href="/inventory/chemicals">
          <Card className="cursor-pointer hover:bg-muted/10 transition-colors duration-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Beaker className="h-5 w-5 mr-2" /> Hóa chất
              </CardTitle>
              <CardDescription>Xem danh sách và quản lý hóa chất</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Tổng số: <strong>{inventoryItems.filter((item: InventoryItem) => item.type === 'chemical').length}</strong> mục
              </p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <User className="h-3 w-3 mr-1" /> Quản lý: {sectionManagers.chemical}
              </p>
            </CardContent>
          </Card>
        </Link>
        

        
        <Link href="/inventory/reference">
          <Card className="cursor-pointer hover:bg-muted/10 transition-colors duration-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bookmark className="h-5 w-5 mr-2" /> Chất đối chiếu
              </CardTitle>
              <CardDescription>Xem danh sách và quản lý chất đối chiếu</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Tổng số: <strong>{inventoryItems.filter((item: InventoryItem) => item.type === 'reference').length}</strong> mục
              </p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <User className="h-3 w-3 mr-1" /> Quản lý: {sectionManagers.reference}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/inventory/equipment">
          <Card className="cursor-pointer hover:bg-muted/10 transition-colors duration-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Microscope className="h-5 w-5 mr-2" /> Thiết bị
              </CardTitle>
              <CardDescription>Xem danh sách và quản lý thiết bị</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Tổng số: <strong>{inventoryItems.filter((item: InventoryItem) => item.type === 'equipment').length}</strong> mục
              </p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <User className="h-3 w-3 mr-1" /> Quản lý: {sectionManagers.equipment}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/inventory/solutions">
          <Card className="cursor-pointer hover:bg-muted/10 transition-colors duration-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <FlaskConical className="h-5 w-5 mr-2" /> Dung dịch chuẩn
              </CardTitle>
              <CardDescription>Xem danh sách và quản lý dung dịch chuẩn</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Tổng số: <strong>{inventoryItems.filter((item: InventoryItem) => item.type === 'solution').length}</strong> mục
              </p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <User className="h-3 w-3 mr-1" /> Quản lý: {sectionManagers.solution}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/inventory/reagents">
          <Card className="cursor-pointer hover:bg-muted/10 transition-colors duration-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <TestTube className="h-5 w-5 mr-2" /> Thuốc thử pha sẵn
              </CardTitle>
              <CardDescription>Xem danh sách và quản lý thuốc thử pha sẵn</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Tổng số: <strong>{inventoryItems.filter((item: InventoryItem) => item.type === 'reagent').length}</strong> mục
              </p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <User className="h-3 w-3 mr-1" /> Quản lý: {sectionManagers.reagent}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Detail view modal */}
      {selectedItem && (
        <InventoryItemDetails 
          item={selectedItem} 
          onClose={() => setSelectedItem(null)}
          onEdit={() => handleEditItem(selectedItem)}
        />
      )}

      {/* Create/Edit modal */}
      {isModalOpen && (
        <InventoryItemModal
          item={selectedItem}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            refetch();
          }}
        />
      )}
    </div>
    </MainLayout>
  );
}