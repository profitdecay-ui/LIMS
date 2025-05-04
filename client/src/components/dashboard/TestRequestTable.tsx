import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Beaker } from "lucide-react";
import { TestRequest } from "@shared/schema";

interface TestRequestTableProps {
  requests: TestRequest[];
  isLoading?: boolean;
}

const colorMap = {
  high: "bg-red-100 text-red-800",
  medium: "bg-amber-100 text-amber-800",
  low: "bg-blue-100 text-blue-800",
};

const statusColorMap = {
  pending: "bg-blue-100 text-blue-800",
  received: "bg-blue-100 text-blue-800",
  assigned: "bg-green-100 text-green-800",
  testing: "bg-amber-100 text-amber-800",
  completed: "bg-green-100 text-green-800",
  approved: "bg-purple-100 text-purple-800",
  rejected: "bg-red-100 text-red-800",
};

const productIconColorMap: Record<string, string> = {
  A: "bg-blue-100 text-blue-600",
  B: "bg-green-100 text-green-600",
  C: "bg-purple-100 text-purple-600",
  D: "bg-indigo-100 text-indigo-600",
  E: "bg-amber-100 text-amber-600",
  F: "bg-red-100 text-red-600",
  G: "bg-teal-100 text-teal-600",
  H: "bg-pink-100 text-pink-600",
};

function getProductIconColor(name: string) {
  const firstChar = name.charAt(0).toUpperCase();
  return productIconColorMap[firstChar] || "bg-gray-100 text-gray-600";
}

export default function TestRequestTable({ requests, isLoading = false }: TestRequestTableProps) {
  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="px-6 py-4 flex flex-row items-center justify-between border-b border-neutral-200">
        <CardTitle className="text-base font-medium">Active Test Requests</CardTitle>
        <Button variant="link" className="text-sm text-primary-600 hover:text-primary-800 p-0">
          View All
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">ID</th>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">Product</th>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">Type</th>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">Priority</th>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">Status</th>
                <th className="font-semibold text-left px-4 py-3 text-sm bg-neutral-50 border-b border-neutral-200">Due Date</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-3 text-center">Loading test requests...</td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-3 text-center">No active test requests</td>
                </tr>
              ) : (
                requests.map((request) => (
                  <tr key={request.id} className="hover:bg-neutral-50">
                    <td className="font-mono text-sm px-4 py-3 border-b border-neutral-200">
                      {request.code}
                    </td>
                    <td className="px-4 py-3 border-b border-neutral-200">
                      <div className="flex items-center">
                        <div className={`h-8 w-8 rounded flex items-center justify-center mr-3 ${getProductIconColor(request.batchNumber)}`}>
                          <Beaker className="h-4 w-4" />
                        </div>
                        <span className="text-sm">{request.batchNumber}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-b border-neutral-200 text-sm">
                      {request.standardId ? "Physical" : "Chemical"}
                    </td>
                    <td className="px-4 py-3 border-b border-neutral-200">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${colorMap[request.priority as keyof typeof colorMap] || colorMap.medium}`}>
                        {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-b border-neutral-200">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${statusColorMap[request.status as keyof typeof statusColorMap] || "bg-gray-100 text-gray-800"}`}>
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-b border-neutral-200 text-sm">
                      {new Date(request.dueDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
