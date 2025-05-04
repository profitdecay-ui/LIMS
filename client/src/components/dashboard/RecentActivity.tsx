import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, CheckCircle, Beaker, Package } from "lucide-react";

interface Activity {
  id: number;
  type: "new_request" | "approved_results" | "standard_updated" | "inventory_adjusted";
  title: string;
  description: string;
  time: string;
  user: string;
}

interface RecentActivityProps {
  activities: Activity[];
  isLoading?: boolean;
}

export default function RecentActivity({ activities, isLoading = false }: RecentActivityProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case "new_request":
        return <PlusCircle className="h-4 w-4" />;
      case "approved_results":
        return <CheckCircle className="h-4 w-4" />;
      case "standard_updated":
        return <Beaker className="h-4 w-4" />;
      case "inventory_adjusted":
        return <Package className="h-4 w-4" />;
      default:
        return <PlusCircle className="h-4 w-4" />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case "new_request":
        return "bg-blue-500";
      case "approved_results":
        return "bg-green-500";
      case "standard_updated":
        return "bg-purple-500";
      case "inventory_adjusted":
        return "bg-amber-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="px-6 py-4 flex flex-row items-center justify-between border-b border-neutral-200">
        <CardTitle className="text-base font-medium">Recent Activity</CardTitle>
        <Button variant="link" className="text-sm text-primary-600 hover:text-primary-800 p-0">
          View All
        </Button>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="text-center py-4">Loading recent activities...</div>
        ) : activities.length === 0 ? (
          <div className="text-center py-4 text-neutral-500">No recent activities</div>
        ) : (
          <div className="relative">
            <div className="absolute top-0 bottom-0 left-4 w-0.5 bg-neutral-200"></div>
            
            <div className="space-y-6">
              {activities.map((activity) => (
                <div key={activity.id} className="flex">
                  <div className={`flex-shrink-0 h-8 w-8 rounded-full ${getColor(activity.type)} flex items-center justify-center text-white z-10`}>
                    {getIcon(activity.type)}
                  </div>
                  <div className="ml-4">
                    <div className="flex items-baseline">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <span className="ml-2 text-xs text-neutral-500">{activity.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-neutral-600">{activity.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
