import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { 
  FileSpreadsheet,
  Clock,
  PackageX,
  Beaker,
  ChevronUp,
  ChevronDown,
  AlertTriangle
} from "lucide-react";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  change?: {
    value: number;
    isPositive: boolean;
  };
  additionalText?: string;
  iconColor?: string;
}

function StatCard({ title, value, icon, change, additionalText, iconColor }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-neutral-500">{title}</h3>
          <div className={`${iconColor || "text-primary-600"}`}>
            {icon}
          </div>
        </div>
        <p className="text-2xl font-semibold">{value}</p>
        {change && (
          <div className="flex items-center mt-2">
            <span className={`text-xs font-medium flex items-center ${change.isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {change.isPositive ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
              {change.value}%
            </span>
            {additionalText && <span className="text-xs text-neutral-500 ml-2">{additionalText}</span>}
          </div>
        )}
        {!change && additionalText && (
          <div className="flex items-center mt-2">
            <span className="text-xs text-neutral-500">{additionalText}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface DashboardStatsProps {
  activeTestRequests: number;
  pendingResults: number;
  lowStockItems: number;
  testMethods: number;
}

export default function DashboardStats({
  activeTestRequests,
  pendingResults,
  lowStockItems,
  testMethods
}: DashboardStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <StatCard
        title="Active Test Requests"
        value={activeTestRequests}
        icon={<FileSpreadsheet className="h-5 w-5" />}
        change={{ value: 12, isPositive: true }}
        additionalText="vs last week"
      />
      
      <StatCard
        title="Pending Results"
        value={pendingResults}
        icon={<Clock className="h-5 w-5" />}
        change={{ value: 5, isPositive: false }}
        additionalText="vs last week"
        iconColor="text-amber-500"
      />
      
      <StatCard
        title="Low Stock Items"
        value={lowStockItems}
        icon={<PackageX className="h-5 w-5" />}
        additionalText="Attention needed"
        iconColor="text-red-600"
      />
      
      <StatCard
        title="Test Methods"
        value={testMethods}
        icon={<Beaker className="h-5 w-5" />}
        additionalText="5 new this month"
        iconColor="text-green-600"
      />
    </div>
  );
}
