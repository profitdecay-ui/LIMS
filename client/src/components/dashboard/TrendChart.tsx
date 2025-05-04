import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";

// Sample data
const weeklyData = [
  { name: "Mon", value: 30 },
  { name: "Tue", value: 45 },
  { name: "Wed", value: 35 },
  { name: "Thu", value: 60 },
  { name: "Fri", value: 50 },
  { name: "Sat", value: 70 },
  { name: "Sun", value: 65 },
  { name: "Mon", value: 55 },
  { name: "Tue", value: 75 }
];

const monthlyData = [
  { name: "Jan", value: 120 },
  { name: "Feb", value: 140 },
  { name: "Mar", value: 170 },
  { name: "Apr", value: 190 },
  { name: "May", value: 160 },
  { name: "Jun", value: 150 }
];

const yearlyData = [
  { name: "2020", value: 1200 },
  { name: "2021", value: 1400 },
  { name: "2022", value: 1600 },
  { name: "2023", value: 1900 }
];

type TimeRange = "weekly" | "monthly" | "yearly";

export default function TrendChart() {
  const [timeRange, setTimeRange] = useState<TimeRange>("weekly");
  
  const data = 
    timeRange === "weekly" ? weeklyData : 
    timeRange === "monthly" ? monthlyData : 
    yearlyData;
  
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-medium">Test Request Trend</h3>
          <div className="flex space-x-2">
            <Button 
              size="sm" 
              variant={timeRange === "weekly" ? "default" : "outline"} 
              className="text-xs rounded-full py-1 h-8"
              onClick={() => setTimeRange("weekly")}
            >
              Weekly
            </Button>
            <Button 
              size="sm" 
              variant={timeRange === "monthly" ? "default" : "outline"} 
              className="text-xs rounded-full py-1 h-8"
              onClick={() => setTimeRange("monthly")}
            >
              Monthly
            </Button>
            <Button 
              size="sm" 
              variant={timeRange === "yearly" ? "default" : "outline"} 
              className="text-xs rounded-full py-1 h-8"
              onClick={() => setTimeRange("yearly")}
            >
              Yearly
            </Button>
          </div>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{
                top: 5,
                right: 10,
                left: 10,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="name" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
              />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 4, fill: "#2563eb" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
