import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/hooks/use-theme";
import { ProtectedRoute } from "@/lib/protected-route";
import AuthPage from "@/pages/auth-page";
import DashboardPage from "@/pages/dashboard-page";
import AdminDashboard from "@/pages/dashboard-admin-page";
import ResearcherDashboard from "@/pages/dashboard-researcher-page";
import AnalystDashboard from "@/pages/dashboard-analyst-page";
import ProductsPage from "@/pages/products-page";
import ProductDetailPage from "@/pages/product-detail-page";
import ProductManagementPage from "@/pages/product-management-page";
import ProductPage from "@/pages/product-page";
import FormulationManagementPage from "@/pages/formulation-management-page";
import FormulationDetailPage from "@/pages/formulation-detail-page";

// Unified Standards Page
import StandardsPage from "@/pages/standards-page";
import StandardComparisonPage from "@/pages/standards-comparison";
import StandardDetailPage from "@/pages/standards-detail";

import InventoryPage from "@/pages/inventory-page";
import ChemicalsPage from "@/pages/inventory/chemicals-page-simple";
import ReferenceStandardsPage from "@/pages/inventory/reference-standards-page";
import EquipmentPage from "@/pages/inventory/equipment-page";
import StandardSolutionsPage from "@/pages/inventory/standard-solutions-page";
import PreparedReagentsPage from "@/pages/inventory/prepared-reagents-page";
import InventoryItemDetailPage from "@/pages/inventory/item-detail-page";
import TestRequestsPage from "@/pages/test-requests-page";
import TestWorkflowPage from "@/pages/test-workflow-page";
import AIAnalysisPage from "@/pages/ai-analysis-page";
import ReportsPage from "@/pages/reports-page";
import UsersPage from "@/pages/users-page";
import SettingsPage from "@/pages/settings-page";
import ProfilePage from "@/pages/profile-page";
import StabilityStudiesPage from "@/pages/stability-studies-page";
import StabilityTimepointsPage from "@/pages/stability-timepoints-page";
import ManageInventoryUsersPage from "@/pages/manage-inventory-users";
import EnhancedTestWorkflowPage from "@/pages/enhanced-test-workflow";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/" component={DashboardPage} />
      <ProtectedRoute path="/dashboard/admin" component={AdminDashboard} />
      <ProtectedRoute path="/dashboard/researcher" component={ResearcherDashboard} />
      <ProtectedRoute path="/dashboard/analyst" component={AnalystDashboard} />
      <ProtectedRoute path="/products" component={ProductManagementPage} />
      <ProtectedRoute path="/products/:id" component={ProductDetailPage} />
      <ProtectedRoute path="/formulation-management" component={FormulationManagementPage} />
      <ProtectedRoute path="/formulations/:id" component={FormulationDetailPage} />
      
      {/* Các trang tiêu chuẩn mới */}
      <ProtectedRoute path="/standards" component={StandardsPage} />
      <ProtectedRoute path="/standards/comparison" component={StandardComparisonPage} />
      <ProtectedRoute path="/standards/:id" component={StandardDetailPage} />
      
      <ProtectedRoute path="/inventory" component={InventoryPage} />
      <ProtectedRoute path="/inventory/chemicals" component={ChemicalsPage} />
      <ProtectedRoute path="/inventory/reference" component={ReferenceStandardsPage} />
      <ProtectedRoute path="/inventory/equipment" component={EquipmentPage} />
      <ProtectedRoute path="/inventory/solutions" component={StandardSolutionsPage} />
      <ProtectedRoute path="/inventory/reagents" component={PreparedReagentsPage} />
      <ProtectedRoute path="/inventory/manage-users" component={ManageInventoryUsersPage} />
      <ProtectedRoute path="/inventory/item/:id" component={InventoryItemDetailPage} />
      <ProtectedRoute path="/test-requests" component={TestRequestsPage} />
      <ProtectedRoute path="/test-workflow" component={TestWorkflowPage} />
      <ProtectedRoute path="/stability/studies" component={StabilityStudiesPage} />
      <ProtectedRoute path="/stability/studies/:id" component={StabilityTimepointsPage} />
      <ProtectedRoute path="/ai-analysis" component={AIAnalysisPage} />
      <ProtectedRoute path="/reports" component={ReportsPage} />
      <ProtectedRoute path="/users" component={UsersPage} />
      <ProtectedRoute path="/settings" component={SettingsPage} />
      <ProtectedRoute path="/profile" component={ProfilePage} />
      <ProtectedRoute path="/test-workflow/enhanced" component={EnhancedTestWorkflowPage} />
      <Route>{() => <NotFound />}</Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <Router />
          <Toaster />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
