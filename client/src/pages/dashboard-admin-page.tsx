import React, { useState, useEffect } from 'react';
import { 
  Beaker, 
  FileCheck, 
  ClipboardCheck, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Calendar, 
  UserCircle, 
  BarChart, 
  Activity, 
  FileText, 
  Users, 
  LayoutDashboard,
  FlaskConical
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MainLayout } from "@/components/layout";

const AdminDashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<any>({});
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [inventorySummary, setInventorySummary] = useState<any[]>([]);
  
  // Fetch real data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Get dashboard data from API
        const response = await fetch('/api/dashboard/admin');
        
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data');
        }
        
        const data = await response.json();
        
        // Set dashboard data from API response
        setStats(data.stats || {});
        setRecentActivity(data.recentActivity || []);
        setUpcomingDeadlines(data.upcomingDeadlines || []);
        setPendingApprovals(data.pendingApprovals || []);
        setInventorySummary(data.inventorySummary || []);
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
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800">Từ chối</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  const getActionBadge = (action: string) => {
    switch(action) {
      case 'create':
        return <Badge className="bg-green-100 text-green-800">Tạo mới</Badge>;
      case 'update':
        return <Badge className="bg-blue-100 text-blue-800">Cập nhật</Badge>;
      case 'delete':
        return <Badge className="bg-red-100 text-red-800">Xóa</Badge>;
      case 'approve':
        return <Badge className="bg-purple-100 text-purple-800">Phê duyệt</Badge>;
      default:
        return <Badge variant="outline">{action}</Badge>;
    }
  };
  
  if (isLoading) {
    return <MainLayout><div className="p-8 text-center">Loading dashboard...</div></MainLayout>;
  }
  
  return (
    <MainLayout>
      <div className="bg-background p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Bảng điều khiển Quản trị viên</h1>
              <p className="text-gray-600">Chào mừng, Admin</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                Báo cáo hôm nay
              </Button>
              <Button className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                Tạo báo cáo mới
              </Button>
            </div>
          </div>
        </div>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-blue-100 text-blue-600 mr-3">
                <Beaker className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Sản phẩm</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.products}</span>
                  <span className="text-xs text-green-600">{stats.active_products} đang hoạt động</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-indigo-100 text-indigo-600 mr-3">
                <FileCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Kiểm nghiệm</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.completed_tests}</span>
                  <span className="text-xs text-yellow-600">{stats.pending_tests} đang chờ</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-yellow-100 text-yellow-600 mr-3">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Lô sản xuất</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.active_batches}</span>
                  <span className="text-xs text-blue-600">đang chế biến</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-green-100 text-green-600 mr-3">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Người dùng</div>
                <div className="text-xl font-semibold">{stats.users}</div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-blue-600" />
                  Hoạt động gần đây
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {recentActivity.map(activity => (
                    <div key={activity.id} className="border rounded-lg p-3 hover:bg-muted/30">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center">
                          <UserCircle className="h-8 w-8 text-gray-400 mr-3" />
                          <div>
                            <div className="font-medium">{activity.user}</div>
                            <div className="text-xs text-gray-500">{activity.role}</div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className="text-xs text-gray-500">{activity.timestamp}</div>
                          {getActionBadge(activity.action)}
                        </div>
                      </div>
                      
                      <div className="mt-2 ml-11">
                        <div className="text-sm">
                          {activity.details}
                        </div>
                        <div className="text-xs text-blue-600 mt-1">
                          {activity.resource_type === 'formulation' ? <FlaskConical className="h-3 w-3 inline mr-1" /> :
                           activity.resource_type === 'test_result' ? <FileCheck className="h-3 w-3 inline mr-1" /> :
                           activity.resource_type === 'standard' ? <ClipboardCheck className="h-3 w-3 inline mr-1" /> :
                           activity.resource_type === 'test_request' ? <Calendar className="h-3 w-3 inline mr-1" /> :
                           activity.resource_type === 'product' ? <Beaker className="h-3 w-3 inline mr-1" /> : null}
                          <span>{activity.resource_name}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Pending Approvals */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  Phê duyệt đang chờ
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Loại</TableHead>
                      <TableHead>Tên</TableHead>
                      <TableHead>Người tạo</TableHead>
                      <TableHead>Ngày tạo</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map(approval => (
                      <TableRow key={approval.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium text-blue-600">{approval.id}</TableCell>
                        <TableCell>{approval.type}</TableCell>
                        <TableCell>{approval.name}</TableCell>
                        <TableCell>{approval.submitted_by}</TableCell>
                        <TableCell>{approval.submitted_date}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-1">
                            <Button size="sm" variant="outline" className="h-8">
                              Xem
                            </Button>
                            <Button size="sm" className="h-8">
                              Phê duyệt
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
          
          <div>
            {/* Upcoming Deadlines */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-red-600" />
                  Deadline sắp tới
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {upcomingDeadlines.map(deadline => (
                    <div key={deadline.id} className="border rounded-lg p-3 hover:bg-muted/30">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <Badge variant="outline" className="mb-1 text-xs">{deadline.type}</Badge>
                          <h3 className="font-medium">{deadline.name}</h3>
                        </div>
                        {getStatusBadge(deadline.status)}
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <div className="text-gray-600">Ngày hết hạn:</div>
                        <div className="font-semibold text-red-600">{deadline.due_date}</div>
                      </div>
                      
                      <div className="flex justify-between text-sm mt-1">
                        <div className="text-gray-600">Người phụ trách:</div>
                        <div>{deadline.responsible}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            {/* Inventory Summary */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <BarChart className="h-5 w-5 mr-2 text-purple-600" />
                  Tóm tắt kho
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Danh mục</TableHead>
                      <TableHead className="text-right">Tổng</TableHead>
                      <TableHead className="text-right">Thiếu</TableHead>
                      <TableHead className="text-right">Hết hạn</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventorySummary.map(category => (
                      <TableRow key={category.id} className="hover:bg-muted/30">
                        <TableCell>{category.name}</TableCell>
                        <TableCell className="text-right">{category.total_items}</TableCell>
                        <TableCell className="text-right">
                          {category.low_stock > 0 ? (
                            <span className="text-yellow-600 font-medium">{category.low_stock}</span>
                          ) : (
                            <span>0</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {category.expired > 0 ? (
                            <span className="text-red-600 font-medium">{category.expired}</span>
                          ) : (
                            <span>0</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default AdminDashboard;