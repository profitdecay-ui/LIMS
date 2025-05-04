import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { 
  BarChart2, 
  Download, 
  Calendar, 
  Filter,
  Printer,
  FileText,
  PieChart,
  LineChart,
  ArrowDownToLine
} from "lucide-react";
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  Cell,
  Legend
} from "recharts";

// Sample data for inventory usage report
const inventoryData = [
  { name: "Methanol", usage: 12.5 },
  { name: "Acetonitrile", usage: 8.2 },
  { name: "Phosphoric Acid", usage: 3.7 },
  { name: "Buffer Solution", usage: 5.1 },
  { name: "Reference Standard A", usage: 2.0 },
  { name: "Reference Standard B", usage: 1.5 },
];

// Sample data for test results report
const testResultsData = [
  { month: "Jan", passed: 65, failed: 7, pending: 12 },
  { month: "Feb", passed: 58, failed: 10, pending: 8 },
  { month: "Mar", passed: 72, failed: 5, pending: 15 },
  { month: "Apr", passed: 80, failed: 3, pending: 10 },
  { month: "May", passed: 75, failed: 8, pending: 7 },
  { month: "Jun", passed: 68, failed: 12, pending: 9 },
];

// Sample data for standards versions report
const standardsData = [
  { name: "Standard A", versions: 3 },
  { name: "Standard B", versions: 5 },
  { name: "Standard C", versions: 2 },
  { name: "Standard D", versions: 4 },
  { name: "Standard E", versions: 6 },
  { name: "Standard F", versions: 1 },
];

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState("last30");
  const [reportFormat, setReportFormat] = useState("pdf");

  return (
    <MainLayout title="Reports">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center mr-4">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Test Reports</p>
                <p className="text-2xl font-semibold">124</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-green-100 text-green-600 flex items-center justify-center mr-4">
                <BarChart2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Pass Rate</p>
                <p className="text-2xl font-semibold">86%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="h-12 w-12 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center mr-4">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">Avg. Completion Time</p>
                <p className="text-2xl font-semibold">2.4 days</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Report Generation</CardTitle>
          <CardDescription>
            Generate detailed reports for inventory, test results, and standards
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="inventory" className="mb-6">
            <TabsList className="grid grid-cols-3 mb-6">
              <TabsTrigger value="inventory">Inventory Usage</TabsTrigger>
              <TabsTrigger value="test-results">Test Results</TabsTrigger>
              <TabsTrigger value="standards">Standards Versions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="inventory">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Date Range</label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select date range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="last7">Last 7 days</SelectItem>
                      <SelectItem value="last30">Last 30 days</SelectItem>
                      <SelectItem value="last90">Last 90 days</SelectItem>
                      <SelectItem value="custom">Custom range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Item Category</label>
                  <Select defaultValue="all">
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="chemicals">Chemicals</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                      <SelectItem value="standards">Reference Standards</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Report Format</label>
                  <Select value={reportFormat} onValueChange={setReportFormat}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv">CSV File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="h-72 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={inventoryData}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'Usage (L/Units)', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip />
                    <Bar dataKey="usage" fill="#3b82f6">
                      {inventoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(${(index * 30) % 360}, 70%, 60%)`} />
                      ))}
                    </Bar>
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex justify-end">
                <Button className="mr-2" variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Customize
                </Button>
                <Button className="mr-2" variant="outline">
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button>
                  <Download className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="test-results">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Date Range</label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select date range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="last7">Last 7 days</SelectItem>
                      <SelectItem value="last30">Last 30 days</SelectItem>
                      <SelectItem value="last90">Last 90 days</SelectItem>
                      <SelectItem value="custom">Custom range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Product</label>
                  <Select defaultValue="all">
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Products</SelectItem>
                      <SelectItem value="product1">Acetaminophen 500mg</SelectItem>
                      <SelectItem value="product2">Amoxicillin 250mg</SelectItem>
                      <SelectItem value="product3">Cetirizine HCl 10mg</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Report Format</label>
                  <Select value={reportFormat} onValueChange={setReportFormat}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv">CSV File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="h-72 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={testResultsData}
                    margin={{
                      top: 20,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="passed" stackId="a" fill="#10b981" name="Passed" />
                    <Bar dataKey="failed" stackId="a" fill="#ef4444" name="Failed" />
                    <Bar dataKey="pending" stackId="a" fill="#f59e0b" name="Pending" />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex justify-end">
                <Button className="mr-2" variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Customize
                </Button>
                <Button className="mr-2" variant="outline">
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button>
                  <Download className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="standards">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Date Range</label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select date range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="last7">Last 7 days</SelectItem>
                      <SelectItem value="last30">Last 30 days</SelectItem>
                      <SelectItem value="last90">Last 90 days</SelectItem>
                      <SelectItem value="custom">Custom range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Category</label>
                  <Select defaultValue="all">
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="physical">Physical Standards</SelectItem>
                      <SelectItem value="chemical">Chemical Standards</SelectItem>
                      <SelectItem value="biological">Biological Standards</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Report Format</label>
                  <Select value={reportFormat} onValueChange={setReportFormat}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                      <SelectItem value="csv">CSV File</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="h-72 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart
                    data={standardsData}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'Number of Versions', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip />
                    <Bar dataKey="versions" fill="#8884d8">
                      {standardsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(${(index * 60) % 360}, 70%, 60%)`} />
                      ))}
                    </Bar>
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="flex justify-end">
                <Button className="mr-2" variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Customize
                </Button>
                <Button className="mr-2" variant="outline">
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button>
                  <Download className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white md:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center">
              <ArrowDownToLine className="mr-2 h-5 w-5 text-primary-600" />
              Saved Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center justify-between p-3 bg-neutral-50 rounded-md">
                <div className="flex items-center">
                  <FileText className="h-5 w-5 text-neutral-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium">Monthly Test Results</p>
                    <p className="text-xs text-neutral-500">Generated 2 days ago</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Download className="h-4 w-4" />
                </Button>
              </li>
              <li className="flex items-center justify-between p-3 bg-neutral-50 rounded-md">
                <div className="flex items-center">
                  <BarChart2 className="h-5 w-5 text-neutral-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium">Inventory Usage Q2</p>
                    <p className="text-xs text-neutral-500">Generated 1 week ago</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Download className="h-4 w-4" />
                </Button>
              </li>
              <li className="flex items-center justify-between p-3 bg-neutral-50 rounded-md">
                <div className="flex items-center">
                  <PieChart className="h-5 w-5 text-neutral-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium">Standards Compliance</p>
                    <p className="text-xs text-neutral-500">Generated 2 weeks ago</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Download className="h-4 w-4" />
                </Button>
              </li>
              <li className="flex items-center justify-between p-3 bg-neutral-50 rounded-md">
                <div className="flex items-center">
                  <LineChart className="h-5 w-5 text-neutral-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium">Annual Performance</p>
                    <p className="text-xs text-neutral-500">Generated 1 month ago</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Download className="h-4 w-4" />
                </Button>
              </li>
            </ul>
          </CardContent>
        </Card>
        
        <Card className="bg-white md:col-span-2">
          <CardHeader>
            <CardTitle>Scheduled Reports</CardTitle>
            <CardDescription>
              Set up automatic report generation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-md">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mr-4">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium">Weekly Test Results Summary</h3>
                    <p className="text-sm text-neutral-500">Sent every Monday at 9:00 AM</p>
                  </div>
                </div>
                <Button variant="outline">Edit</Button>
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-md">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center mr-4">
                    <BarChart2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium">Monthly Inventory Status</h3>
                    <p className="text-sm text-neutral-500">Sent on the 1st of each month</p>
                  </div>
                </div>
                <Button variant="outline">Edit</Button>
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-md">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mr-4">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium">Quarterly Standards Review</h3>
                    <p className="text-sm text-neutral-500">Sent on the first day of each quarter</p>
                  </div>
                </div>
                <Button variant="outline">Edit</Button>
              </div>
            </div>
            
            <div className="mt-6">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Schedule New Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
