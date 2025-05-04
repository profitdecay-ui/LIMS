import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  ClipboardList, 
  Plus, 
  Search,
  Calendar,
  FileText,
  Beaker
} from "lucide-react";
import { TestRequest } from "@shared/schema";

export default function TestRequestsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/test-requests"],
  });

  // Parse test requests data
  const testRequests = data?.data || [];

  // Filter and search test requests
  const filteredRequests = testRequests.filter(request => {
    const matchesSearch = (request.code?.toLowerCase().includes(searchTerm.toLowerCase()) || false) || 
                         ((request.batch_number?.toLowerCase?.().includes(searchTerm.toLowerCase())) || false);
    const matchesFilter = filter === "all" || request.status === filter;
    return matchesSearch && matchesFilter;
  });

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    let color;
    
    switch (status) {
      case "pending":
        color = "bg-blue-100 text-blue-800";
        break;
      case "received":
        color = "bg-blue-100 text-blue-800";
        break;
      case "assigned":
        color = "bg-green-100 text-green-800";
        break;
      case "testing":
        color = "bg-amber-100 text-amber-800";
        break;
      case "completed":
        color = "bg-green-100 text-green-800";
        break;
      case "rejected":
        color = "bg-red-100 text-red-800";
        break;
      default:
        color = "bg-neutral-100 text-neutral-800";
    }
    
    return (
      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${color}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  // Priority badge component
  const PriorityBadge = ({ priority }: { priority: string }) => {
    let color;
    
    switch (priority) {
      case "high":
        color = "bg-red-100 text-red-800";
        break;
      case "medium":
        color = "bg-amber-100 text-amber-800";
        break;
      case "low":
        color = "bg-blue-100 text-blue-800";
        break;
      default:
        color = "bg-neutral-100 text-neutral-800";
    }
    
    return (
      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${color}`}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </span>
    );
  };

  return (
    <MainLayout title="Test Requests">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Test Requests</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New Test Request
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Test Requests</CardTitle>
          <CardDescription>
            Manage sample testing requests and track their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-neutral-500" />
              <Input
                placeholder="Search requests..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select
              value={filter}
              onValueChange={setFilter}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="testing">Testing</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="text-center py-6">Loading test requests...</div>
          ) : error ? (
            <div className="text-center text-red-500 py-6">
              Error loading test requests
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request ID</TableHead>
                    <TableHead>Batch Number</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-4">
                        No test requests found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.code}</TableCell>
                        <TableCell>{request.batch_number}</TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mr-2">
                              <Beaker className="h-4 w-4" />
                            </div>
                            Product #{request.product_id}
                          </div>
                        </TableCell>
                        <TableCell>
                          <PriorityBadge priority={request.priority || 'normal'} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={request.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 text-neutral-500" />
                            {new Date(request.request_date).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm">
                              <FileText className="h-4 w-4 mr-1" /> View
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="text-sm text-neutral-500">
            Showing {filteredRequests.length} of {testRequests.length} test requests
          </div>
        </CardFooter>
      </Card>
    </MainLayout>
  );
}
