import React from "react";
import { InventoryAlert } from "@/lib/types";
import { STATUS_COLORS } from "@/lib/constants";

interface InventoryAlertsProps {
  alerts: InventoryAlert[];
  isLoading?: boolean;
}

const InventoryAlerts: React.FC<InventoryAlertsProps> = ({ 
  alerts,
  isLoading = false
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Cảnh báo vật tư</h3>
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
        <h3 className="text-lg font-semibold text-gray-900">Cảnh báo vật tư</h3>
        <a href="#" className="text-sm text-primary-600 hover:text-primary-800">Xem tất cả</a>
      </div>
      
      <div className="space-y-4">
        {alerts.length === 0 ? (
          <div className="text-center text-gray-500 py-4">
            Không có cảnh báo vật tư
          </div>
        ) : (
          alerts.map((alert) => {
            const alertStyle = STATUS_COLORS[alert.type];
            
            return (
              <div 
                key={alert.id} 
                className={`flex items-center p-3 ${alertStyle.bg} rounded-lg border ${alertStyle.border}`}
              >
                <div className={`flex-shrink-0 ${alertStyle.icon} mr-3`}>
                  <i className={`fas fa-${alert.type === 'expiring' ? 'exclamation-circle' : 'exclamation-triangle'}`}></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {alert.name}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {alert.details}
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

export default InventoryAlerts;
