import React from "react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  change: {
    value: string;
    isPositive: boolean;
    description: string;
  };
  bgColor?: string;
  textColor?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  icon,
  change,
  bgColor = "bg-primary-100",
  textColor = "text-primary-600"
}) => {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h2 className="text-2xl font-bold mt-1 text-gray-900">{value}</h2>
        </div>
        <div className={`rounded-full p-2 ${bgColor} ${textColor}`}>
          <i className={`fas fa-${icon} text-lg`}></i>
        </div>
      </div>
      <div className="mt-3 flex items-center">
        <span className={`text-sm font-medium ${change.isPositive ? 'text-success' : 'text-danger'}`}>
          <i className={`fas fa-arrow-${change.isPositive ? 'up' : 'down'} mr-1`}></i> {change.value}
        </span>
        <span className="text-xs text-gray-500 ml-2">{change.description}</span>
      </div>
    </div>
  );
};

export default StatsCard;
