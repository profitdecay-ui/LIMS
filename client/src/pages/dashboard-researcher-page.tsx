import React, { useState, useEffect } from 'react';
import { 
  Beaker, 
  FileCheck, 
  ClipboardCheck, 
  Clock, 
  AlertTriangle, 
  Calendar, 
  UserCircle, 
  BarChart, 
  Activity, 
  FileText, 
  Users, 
  FlaskConical,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from 'wouter';
import { MainLayout } from "@/components/layout";

const ResearcherDashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<any>({});
  const [activeFormulations, setActiveFormulations] = useState<any[]>([]);
  const [pendingTests, setPendingTests] = useState<any[]>([]);
  const [recentProducts, setRecentProducts] = useState<any[]>([]);
  
  // Fetch real data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Get dashboard data from API
        const response = await fetch('/api/dashboard/researcher');
        
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data');
        }
        
        const data = await response.json();
        
        // Set dashboard data from API response
        setStats(data.stats || {});
        setActiveFormulations(data.activeFormulations || []);
        setPendingTests(data.pendingTests || []);
        setRecentProducts(data.recentProducts || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'completed':
      case 'approved':
        return <Badge className="bg-green-100 text-green-800">Hoàn thành</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Chờ xử lý</Badge>;
      case 'in-progress':
        return <Badge className="bg-blue-100 text-blue-800">Đang xử lý</Badge>;
      case 'cancelled':
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800">Từ chối</Badge>;
      case 'draft':
        return <Badge variant="outline">Bản nháp</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  if (isLoading) {
    return <MainLayout><div className="p-8 text-center">Loading dashboard...</div></MainLayout>;
  }
  
  return (
    <MainLayout>
      <div className="bg-gray-50 p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Bảng điều khiển Nghiên cứu viên</h1>
              <p className="text-gray-600">Chào mừng trở lại</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="flex items-center gap-1">
                <FlaskConical className="h-4 w-4" />
                Công thức mới
              </Button>
              <Button className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                Báo cáo phân tích
              </Button>
            </div>
          </div>
        </div>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-purple-100 text-purple-600 mr-3">
                <Beaker className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Sản phẩm đang nghiên cứu</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.active_projects}</span>
                  <span className="text-xs text-green-600">{stats.complete_percentage}% tiến độ</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-blue-100 text-blue-600 mr-3">
                <FlaskConical className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Công thức</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.formulations}</span>
                  <span className="text-xs text-yellow-600">{stats.active_formulations} đang hoạt động</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-yellow-100 text-yellow-600 mr-3">
                <FileCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Yêu cầu kiểm nghiệm</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.test_requests}</span>
                  <span className="text-xs text-blue-600">{stats.pending_tests} đang chờ</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-green-100 text-green-600 mr-3">
                <ClipboardCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Kiểm nghiệm hoàn thành</div>
                <div className="text-xl font-semibold">{stats.completed_tests}</div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Formulations */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <FlaskConical className="h-5 w-5 mr-2 text-blue-600" />
                  Công thức đang phát triển
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {activeFormulations.map(formulation => (
                    <div key={formulation.id} className="border rounded-lg p-3 hover:bg-gray-50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{formulation.name}</h3>
                            <Badge variant="outline" className="text-xs">v{formulation.version}</Badge>
                          </div>
                          <div className="text-xs text-gray-500">Sản phẩm: {formulation.product_name}</div>
                        </div>
                        {getStatusBadge(formulation.status)}
                      </div>

                      <div className="mt-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-500">Tiến độ</span>
                          <span className="font-medium">{formulation.progress}%</span>
                        </div>
                        <Progress value={formulation.progress} className="h-2" />
                      </div>
                      
                      <div className="flex justify-between mt-3">
                        <div className="text-xs text-gray-600">
                          {formulation.ingredient_count} thành phần
                        </div>
                        <Link href={`/formulations/${formulation.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-blue-600 hover:text-blue-800">
                            Xem chi tiết
                            <ChevronRight className="ml-1 h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 text-center">
                  <Link href="/formulations">
                    <Button variant="outline" className="w-full">Xem tất cả công thức</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Pending Tests */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <FileCheck className="h-5 w-5 mr-2 text-yellow-600" />
                  Yêu cầu kiểm nghiệm đang chờ
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Loại mẫu</TableHead>
                      <TableHead>Ngày yêu cầu</TableHead>
                      <TableHead>Deadline</TableHead>
                      <TableHead className="text-right">Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingTests.map(test => (
                      <TableRow key={test.id} className="hover:bg-gray-50">
                        <TableCell className="font-medium text-blue-600">#{test.id}</TableCell>
                        <TableCell>{test.sample_type}</TableCell>
                        <TableCell>{test.requested_date}</TableCell>
                        <TableCell>{test.deadline}</TableCell>
                        <TableCell className="text-right">
                          {getStatusBadge(test.status)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-4 text-center">
                  <Link href="/test-requests">
                    <Button variant="outline" className="w-full">Xem tất cả yêu cầu</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div>
            {/* Recent Products */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Beaker className="h-5 w-5 mr-2 text-purple-600" />
                  Sản phẩm gần đây
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {recentProducts.map(product => (
                    <div key={product.id} className="border rounded-lg p-3 hover:bg-gray-50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-medium">{product.name}</h3>
                          <div className="text-xs text-gray-500">Mã: {product.code}</div>
                        </div>
                        {getStatusBadge(product.status)}
                      </div>
                      
                      <div className="flex justify-between text-sm mt-3">
                        <div className="text-gray-600">Dạng bào chế:</div>
                        <div>{product.dosage_form}</div>
                      </div>
                      
                      <div className="flex justify-between text-sm mt-1">
                        <div className="text-gray-600">Công thức:</div>
                        <div>{product.formulation_count}</div>
                      </div>
                      
                      <Link href={`/products/${product.id}`}>
                        <Button variant="ghost" size="sm" className="w-full mt-3 text-blue-600 hover:text-blue-800">
                          Xem chi tiết
                          <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 text-center">
                  <Link href="/products">
                    <Button variant="outline" className="w-full">Xem tất cả sản phẩm</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
            
            {/* Quick Actions */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-green-600" />
                  Thao tác nhanh
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <FlaskConical className="mr-2 h-4 w-4" />
                    Tạo công thức mới
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <FileCheck className="mr-2 h-4 w-4" />
                    Tạo yêu cầu kiểm nghiệm
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <ClipboardCheck className="mr-2 h-4 w-4" />
                    Tiêu chuẩn & Phương pháp
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Calendar className="mr-2 h-4 w-4" />
                    Lịch biểu dự án
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <BarChart className="mr-2 h-4 w-4" />
                    Báo cáo phân tích
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ResearcherDashboard;