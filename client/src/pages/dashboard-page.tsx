import { useQuery } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout";
import DashboardStats from "@/components/dashboard/DashboardStats";
import TrendChart from "@/components/dashboard/TrendChart";
import PieChart from "@/components/dashboard/PieChart";
import TestRequestTable from "@/components/dashboard/TestRequestTable";
import AssignmentsList from "@/components/dashboard/AssignmentsList";
import InventoryAlerts from "@/components/dashboard/InventoryAlerts";
import RecentActivity from "@/components/dashboard/RecentActivity";
import { useAuth } from "@/hooks/use-auth";
import AdminDashboard from "./dashboard-admin-page";
import AnalystDashboard from "./dashboard-analyst-page";
import ResearcherDashboard from "./dashboard-researcher-page";

export default function DashboardPage() {
  const { user } = useAuth();
  
  // Check user role and team to render the appropriate dashboard
  if (user?.role === "admin" || (user?.position === "manager" && user?.team === "manager")) {
    return <AdminDashboard />;
  } else if (user?.team === "testing" || user?.role === "analyst") {
    return <AnalystDashboard />;
  } else if (user?.team === "research" || user?.role === "researcher") {
    return <ResearcherDashboard />;
  }
  
  // Default dashboard for other roles (like manager or undefined roles)
  const isManager = user?.role === "manager";
  const dashboardEndpoint = isManager ? "/api/dashboard/manager" : "/api/dashboard/analyst";
  
  interface DashboardData {
    stats?: {
      activeTestRequests?: number;
      pendingResults?: number;
      lowStockItems?: number;
      testMethods?: number;
      activeAssignments?: number;
      completedToday?: number;
      pendingReview?: number;
    };
    testResultsData?: {
      passed: number;
      inProgress: number;
      failed: number;
    };
    activeRequests?: any[];
    inventoryAlerts?: any[];
    recentActivity?: any[];
    recentAssignments?: any[];
  }

  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: [dashboardEndpoint],
  });

  // Data will be fetched from API endpoints

  // Handle loading state
  if (isLoading) {
    return (
      <MainLayout title="Dashboard">
        <div className="flex justify-center items-center h-full">
          <p>Loading dashboard data...</p>
        </div>
      </MainLayout>
    );
  }

  // Handle error state
  if (error) {
    return (
      <MainLayout title="Dashboard">
        <div className="flex justify-center items-center h-full">
          <p className="text-red-500">Failed to load dashboard data</p>
        </div>
      </MainLayout>
    );
  }

  // Manager dashboard
  if (isManager) {
    return (
      <MainLayout title="Dashboard">
        {/* Dashboard Stats */}
        <DashboardStats
          activeTestRequests={data?.stats?.activeTestRequests || 0}
          pendingResults={data?.stats?.pendingResults || 0}
          lowStockItems={data?.stats?.lowStockItems || 0}
          testMethods={data?.stats?.testMethods || 0}
        />

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <TrendChart />
          <PieChart data={data?.testResultsData || { passed: 65, inProgress: 20, failed: 15 }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Active Test Requests Table */}
          <TestRequestTable
            requests={data?.activeRequests || []}
            isLoading={isLoading}
          />
          
          {/* Your Assignments */}
          <AssignmentsList
            todayAssignments={[]}
            tomorrowAssignments={[]}
            isLoading={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Inventory Alerts */}
          <InventoryAlerts
            alerts={data?.inventoryAlerts || []}
            isLoading={isLoading}
          />
          
          {/* Recent Activity */}
          <RecentActivity
            activities={data?.recentActivity || []}
            isLoading={isLoading}
          />
        </div>
      </MainLayout>
    );
  }
  
  // Default analyst dashboard
  return (
    <MainLayout title="Dashboard">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="col-span-2">
          <h2 className="text-xl font-semibold mb-4">My Assignments</h2>
          <AssignmentsList
            todayAssignments={data?.recentAssignments || []}
            tomorrowAssignments={[]}
            isLoading={isLoading}
          />
        </div>
        
        <div>
          <h2 className="text-xl font-semibold mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-lg shadow border border-neutral-200">
              <h3 className="text-sm font-medium text-neutral-500 mb-2">Active Assignments</h3>
              <p className="text-2xl font-semibold">{data?.stats?.activeAssignments || 0}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow border border-neutral-200">
              <h3 className="text-sm font-medium text-neutral-500 mb-2">Completed Today</h3>
              <p className="text-2xl font-semibold">{data?.stats?.completedToday || 0}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow border border-neutral-200">
              <h3 className="text-sm font-medium text-neutral-500 mb-2">Pending Review</h3>
              <p className="text-2xl font-semibold">{data?.stats?.pendingReview || 0}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border border-neutral-200">
          <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
          <RecentActivity
            activities={data?.recentActivity || []}
            isLoading={isLoading}
          />
        </div>
      </div>
    </MainLayout>
  );
}
