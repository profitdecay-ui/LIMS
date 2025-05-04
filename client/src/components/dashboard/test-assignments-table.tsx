import React from "react";
import { TestAssignment } from "@/lib/types";
import { STATUS_COLORS } from "@/lib/constants";
import { Link } from "wouter";

interface TestAssignmentsTableProps {
  assignments: TestAssignment[];
  isLoading?: boolean;
}

const TestAssignmentsTable: React.FC<TestAssignmentsTableProps> = ({ 
  assignments,
  isLoading = false
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Phân công kiểm nghiệm gần đây</h3>
        </div>
        <div className="p-6 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Phân công kiểm nghiệm gần đây</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Mã phiếu
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Sản phẩm
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Phương pháp
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Người thực hiện
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Hạn hoàn thành
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Trạng thái
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {assignments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                  Không có dữ liệu phân công kiểm nghiệm
                </td>
              </tr>
            ) : (
              assignments.map((assignment) => {
                const statusColor = 
                  assignment.status === "assigned" ? STATUS_COLORS.pending :
                  assignment.status === "in_progress" ? STATUS_COLORS.in_progress :
                  assignment.status === "completed" ? STATUS_COLORS.completed :
                  assignment.status === "verified" ? STATUS_COLORS.verified :
                  STATUS_COLORS.rejected;
                
                return (
                  <tr key={assignment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-primary-600">
                      <Link href={`/test-requests/${assignment.testRequestId}`}>
                        <a>{`KN${assignment.id.toString().padStart(6, '0')}`}</a>
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {assignment.product?.name || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {assignment.testMethod?.name || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {assignment.assignee?.avatarUrl ? (
                          <img 
                            className="h-6 w-6 rounded-full" 
                            src={assignment.assignee.avatarUrl} 
                            alt={assignment.assignee.fullName} 
                          />
                        ) : (
                          <div className="h-6 w-6 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-xs font-medium text-gray-600">
                              {assignment.assignee?.fullName.charAt(0) || "?"}
                            </span>
                          </div>
                        )}
                        <div className="ml-2 text-sm text-gray-900">
                          {assignment.assignee?.fullName || "Chưa phân công"}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(assignment.dueDate).toLocaleDateString("vi-VN")}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColor.bg} ${statusColor.text}`}>
                        {assignment.status === "assigned" ? "Mới phân công" :
                         assignment.status === "in_progress" ? "Đang thực hiện" :
                         assignment.status === "completed" ? "Hoàn thành" :
                         assignment.status === "verified" ? "Đã xác nhận" :
                         "Từ chối"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {assignments.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <span className="text-sm text-gray-700">
            Hiển thị {Math.min(assignments.length, 4)} trong số {assignments.length} kết quả
          </span>
          <div className="flex space-x-2">
            <a href="#" className="px-3 py-1 rounded border border-gray-300 text-sm">Trước</a>
            <a href="#" className="px-3 py-1 rounded bg-primary-600 text-white text-sm">1</a>
            <a href="#" className="px-3 py-1 rounded border border-gray-300 text-sm">2</a>
            <a href="#" className="px-3 py-1 rounded border border-gray-300 text-sm">3</a>
            <a href="#" className="px-3 py-1 rounded border border-gray-300 text-sm">Sau</a>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestAssignmentsTable;
