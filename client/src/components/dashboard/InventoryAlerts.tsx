import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock } from "lucide-react";

interface InventoryAlert {
  id: number;
  name: string;
  type: "low_stock" | "expiring";
  value: string;
}

interface InventoryAlertsProps {
  alerts: InventoryAlert[];
  isLoading?: boolean;
}

export default function InventoryAlerts({ alerts, isLoading = false }: InventoryAlertsProps) {
  return (
    <Card>
      <CardHeader className="px-6 py-4 flex flex-row items-center justify-between border-b border-neutral-200">
        <CardTitle className="text-base font-medium">Inventory Alerts</CardTitle>
        <Button variant="link" className="text-sm text-primary-600 hover:text-primary-800 p-0">
          Manage
        </Button>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="text-center py-4">Loading inventory alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-4 text-neutral-500">No alerts at this time</div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-center">
                <div className={`h-10 w-10 rounded flex items-center justify-center mr-4 ${
                  alert.type === "low_stock" ? "bg-red-100 text-red-500" : "bg-amber-100 text-amber-500"
                }`}>
                  {alert.type === "low_stock" ? <AlertTriangle className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium">{alert.name}</h4>
                  <p className={`text-xs ${alert.type === "low_stock" ? "text-red-600" : "text-amber-600"}`}>
                    {alert.value}
                  </p>
                </div>
                <Button variant="link" className="text-sm font-medium p-0">
                  {alert.type === "low_stock" ? "Order" : "View"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
