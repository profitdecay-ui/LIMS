import React, { useState, useEffect } from 'react';
import { 
  Beaker, 
  FileCheck, 
  ClipboardCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  UserCircle, 
  BarChart, 
  Activity, 
  FileText, 
  Users, 
  FlaskConical,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from 'wouter';
import { MainLayout } from "@/components/layout";

const AnalystDashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<any>({});
  const [testResultsData, setTestResultsData] = useState<any[]>([]);
  const [activeAssignments, setActiveAssignments] = useState<any[]>([]);
  const [todayAssignments, setTodayAssignments] = useState<any[]>([]);
  
  // Fetch real data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Get dashboard data from API
        const response = await fetch('/api/dashboard/analyst');
        
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data');
        }
        
        const data = await response.json();
        
        // Set dashboard data from API response
        setStats(data.stats || {});
        setTestResultsData(data.testResultsData || []);
        setActiveAssignments(data.activeAssignments || []);
        setTodayAssignments(data.todayAssignments || []);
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
        return <Badge className="bg-red-100 text-red-800">Không đạt</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Đã hủy</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  if (isLoading) {
    return <MainLayout><div className="p-8 text-center">Loading dashboard...</div></MainLayout>;
  }
  
  // Calculate pass rate percentages for the chart
  const passRate = stats.pass_rate || 0;
  const failRate = 100 - passRate;
  
  return (
    <MainLayout>
      <div className="bg-gray-50 p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Bảng điều khiển Kiểm nghiệm viên</h1>
              <p className="text-gray-600">Chào mừng trở lại</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="flex items-center gap-1">
                <FileCheck className="h-4 w-4" />
                Kết quả kiểm nghiệm
              </Button>
              <Button className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                Báo cáo mới
              </Button>
            </div>
          </div>
        </div>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-blue-100 text-blue-600 mr-3">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Tỷ lệ đạt</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.pass_rate}%</span>
                  <span className="text-xs text-green-600">{stats.passed_tests} mẫu đạt</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-yellow-100 text-yellow-600 mr-3">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Kiểm nghiệm hôm nay</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.today_tests}</span>
                  <span className="text-xs text-blue-600">{stats.pending_today} đang chờ</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-red-100 text-red-600 mr-3">
                <XCircle className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Mẫu không đạt</div>
                <div className="flex items-baseline">
                  <span className="text-xl font-semibold mr-2">{stats.failed_tests}</span>
                  <span className="text-xs text-red-600">{stats.fail_rate}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 flex items-center">
              <div className="p-2 rounded-md bg-green-100 text-green-600 mr-3">
                <FileCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm text-gray-500">Tổng kiểm nghiệm</div>
                <div className="text-xl font-semibold">{stats.total_tests}</div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Test Results */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <FileCheck className="h-5 w-5 mr-2 text-blue-600" />
                  Kết quả kiểm nghiệm gần đây
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Mẫu</TableHead>
                      <TableHead>Tiêu chuẩn</TableHead>
                      <TableHead>Ngày hoàn thành</TableHead>
                      <TableHead className="text-right">Kết quả</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {testResultsData.map(result => (
                      <TableRow key={result.id} className="hover:bg-gray-50">
                        <TableCell className="font-medium text-blue-600">#{result.id}</TableCell>
                        <TableCell>{result.sample_name}</TableCell>
                        <TableCell>{result.standard_name}</TableCell>
                        <TableCell>{result.completed_date}</TableCell>
                        <TableCell className="text-right">
                          {result.result === 'pass' ? (
                            <Badge className="bg-green-100 text-green-800">Đạt</Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-800">Không đạt</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-4 text-center">
                  <Link href="/test-results">
                    <Button variant="outline" className="w-full">Xem tất cả kết quả</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Active Assignments */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2 text-yellow-600" />
                  Phân công kiểm nghiệm đang thực hiện
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {activeAssignments.map(assignment => (
                    <div key={assignment.id} className="border rounded-lg p-3 hover:bg-gray-50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{assignment.sample_name}</h3>
                            <Badge variant="outline" className="text-xs">#{assignment.id}</Badge>
                          </div>
                          <div className="text-xs text-gray-500">
                            {assignment.test_method}
                          </div>
                        </div>
                        {getStatusBadge(assignment.status)}
                      </div>
                      
                      <div className="flex justify-between text-sm mt-2">
                        <div className="text-gray-600">Ngày yêu cầu:</div>
                        <div>{assignment.request_date}</div>
                      </div>
                      
                      <div className="flex justify-between text-sm mt-1">
                        <div className="text-gray-600">Deadline:</div>
                        <div className="font-medium text-red-600">{assignment.deadline}</div>
                      </div>
                      
                      <div className="mt-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-500">Tiến độ</span>
                          <span className="font-medium">{assignment.progress}%</span>
                        </div>
                        <Progress value={assignment.progress} className="h-2" />
                      </div>
                      
                      <div className="flex justify-end mt-3">
                        <Link href={`/test-assignments/${assignment.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-blue-600 hover:text-blue-800">
                            Chi tiết
                            <ChevronRight className="ml-1 h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div>
            {/* Pass Rate Chart */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <BarChart className="h-5 w-5 mr-2 text-green-600" />
                  Tỷ lệ đạt/không đạt
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="flex justify-center mb-4">
                  <div className="relative w-32 h-32">
                    {/* Simple visual representation of pass rate */}
                    <div className="w-full h-full rounded-full bg-gray-200">
                      <div 
                        className="absolute top-0 left-0 w-full h-full rounded-full bg-green-500"
                        style={{ 
                          background: `conic-gradient(#10b981 ${passRate}%, #f87171 0%)`,
                          clipPath: 'circle(50% at 50% 50%)'
                        }}
                      ></div>
                      <div className="absolute top-0 left-0 w-full h-full rounded-full flex items-center justify-center">
                        <div className="text-2xl font-bold">{passRate}%</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-center space-x-4">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                    <div className="text-sm">Đạt: {stats.passed_tests}</div>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-red-400 mr-2"></div>
                    <div className="text-sm">Không đạt: {stats.failed_tests}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Today's Assignments */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                  Kiểm nghiệm hôm nay
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3">
                  {todayAssignments.map(assignment => (
                    <div key={assignment.id} className="border rounded-lg p-3 hover:bg-gray-50">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">{assignment.sample_name}</div>
                          <div className="text-xs text-gray-500">{assignment.test_method}</div>
                        </div>
                        {getStatusBadge(assignment.status)}
                      </div>
                      
                      <div className="flex justify-between mt-2 text-xs">
                        <span className="text-gray-500">#{assignment.id}</span>
                        <span>Deadline: {assignment.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 text-center">
                  <Link href="/test-assignments">
                    <Button variant="outline" className="w-full">Tất cả phân công</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
            
            {/* Quick Actions */}
            <Card className="mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-blue-600" />
                  Thao tác nhanh
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <FileCheck className="mr-2 h-4 w-4" />
                    Nhập kết quả kiểm nghiệm
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Clock className="mr-2 h-4 w-4" />
                    Phân công của tôi
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <ClipboardCheck className="mr-2 h-4 w-4" />
                    Tiêu chuẩn và phương pháp
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <FileText className="mr-2 h-4 w-4" />
                    Tạo báo cáo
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

export default AnalystDashboard;