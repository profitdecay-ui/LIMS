import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreVertical } from "lucide-react";
import {
  PieChart as ReChartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend
} from "recharts";

interface PieChartProps {
  data: {
    passed: number;
    inProgress: number;
    failed: number;
  };
}

export default function PieChart({ data }: PieChartProps) {
  const chartData = [
    { name: 'Passed', value: data.passed, color: '#10b981' },
    { name: 'In Progress', value: data.inProgress, color: '#3b82f6' },
    { name: 'Failed', value: data.failed, color: '#ef4444' },
  ];

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-medium">Test Results Distribution</h3>
          <Button variant="ghost" size="icon">
            <MoreVertical className="h-5 w-5 text-neutral-500" />
          </Button>
        </div>
        
        <div className="flex">
          <div className="w-1/2">
            <div className="h-52 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <ReChartsPie>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </ReChartsPie>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="w-1/2 flex items-center">
            <div className="space-y-4 w-full">
              {chartData.map((entry, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div 
                      className="h-3 w-3 rounded-sm mr-3" 
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="text-sm text-neutral-700">{entry.name}</span>
                  </div>
                  <span className="text-sm font-medium">{entry.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
