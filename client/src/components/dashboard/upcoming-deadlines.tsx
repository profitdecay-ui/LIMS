import React from "react";
import { Deadline } from "@/lib/types";

interface UpcomingDeadlinesProps {
  deadlines: Deadline[];
  isLoading?: boolean;
}

const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({ 
  deadlines,
  isLoading = false
}) => {
  const getIconAndColorByType = (type: string) => {
    switch (type) {
      case "report":
        return { icon: "file-alt", bg: "bg-warning-100", text: "text-warning-600" };
      case "test":
        return { icon: "flask", bg: "bg-danger-100", text: "text-danger-600" };
      case "maintenance":
        return { icon: "clipboard-check", bg: "bg-info-100", text: "text-info-600" };
      default:
        return { icon: "calendar", bg: "bg-gray-100", text: "text-gray-600" };
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Deadline gần nhất</h3>
          <a href="#" className="text-sm text-primary-600 hover:text-primary-800">Xem tất cả</a>
        </div>
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Deadline gần nhất</h3>
        <a href="#" className="text-sm text-primary-600 hover:text-primary-800">Xem tất cả</a>
      </div>
      
      <div className="space-y-5">
        {deadlines.length === 0 ? (
          <div className="text-center text-gray-500 py-4">
            Không có deadline trong thời gian tới
          </div>
        ) : (
          deadlines.map((deadline) => {
            const { icon, bg, text } = getIconAndColorByType(deadline.type);
            const priorityColor = 
              deadline.priority === "urgent" ? "text-danger-600" :
              deadline.priority === "high" ? "text-warning-600" :
              deadline.priority === "medium" ? "text-info-600" :
              "text-gray-600";
            
            return (
              <div key={deadline.id} className="flex items-start">
                <div className={`flex-shrink-0 p-2 rounded-lg mr-3 ${bg} ${text}`}>
                  <i className={`fas fa-${icon}`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {deadline.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Hạn nộp: <span className={`font-medium ${priorityColor}`}>
                      {new Date(deadline.dueDate).toLocaleDateString("vi-VN")} 
                      ({deadline.daysRemaining} ngày nữa)
                    </span>
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UpcomingDeadlines;
