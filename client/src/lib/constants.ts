// Navigation items for sidebar
export const NAVIGATION_ITEMS = [
  {
    section: "Main",
    items: [
      { name: "Dashboard", path: "/", icon: "chart-line" },
      { name: "Sản phẩm", path: "/products", icon: "flask" },
      { name: "Tiêu chuẩn", path: "/standards", icon: "book" },
      { name: "Kho vật tư", path: "/inventory", icon: "boxes-stacked" },
      { name: "Yêu cầu Kiểm nghiệm", path: "/test-requests", icon: "vial" }
    ]
  },
  {
    section: "Quản lý",
    items: [
      { name: "Người dùng", path: "/users", icon: "users" },
      { name: "Báo cáo", path: "/reports", icon: "file-alt" },
      { name: "Công cụ AI", path: "/ai-tools", icon: "robot" }
    ]
  }
];

// Status colors 
export const STATUS_COLORS = {
  // Test request status colors
  pending: { bg: "bg-purple-100", text: "text-purple-800" },
  in_progress: { bg: "bg-yellow-100", text: "text-yellow-800" },
  completed: { bg: "bg-green-100", text: "text-green-800" },
  cancelled: { bg: "bg-gray-100", text: "text-gray-800" },
  rejected: { bg: "bg-red-100", text: "text-red-800" },
  verified: { bg: "bg-blue-100", text: "text-blue-800" },
  
  // Priority colors
  low: { bg: "bg-blue-100", text: "text-blue-800" },
  medium: { bg: "bg-green-100", text: "text-green-800" },
  high: { bg: "bg-yellow-100", text: "text-yellow-800" },
  urgent: { bg: "bg-red-100", text: "text-red-800" },
  
  // Product status colors
  draft: { bg: "bg-gray-100", text: "text-gray-800" },
  development: { bg: "bg-indigo-100", text: "text-indigo-800" },
  active: { bg: "bg-green-100", text: "text-green-800" },
  discontinued: { bg: "bg-red-100", text: "text-red-800" },
  
  // Inventory status colors
  depleted: { bg: "bg-red-100", text: "text-red-800" },
  expired: { bg: "bg-red-100", text: "text-red-800" },
  maintenance: { bg: "bg-yellow-100", text: "text-yellow-800" },
  
  // Alert types
  expiring: { bg: "bg-red-50", border: "border-red-200", icon: "text-danger" },
  low_stock: { bg: "bg-yellow-50", border: "border-yellow-200", icon: "text-warning" }
};

// Form options
export const FORM_OPTIONS = {
  priorities: [
    { value: "low", label: "Thấp" },
    { value: "medium", label: "Trung bình" },
    { value: "high", label: "Cao" },
    { value: "urgent", label: "Khẩn cấp" }
  ],
  productStatuses: [
    { value: "draft", label: "Nháp" },
    { value: "development", label: "Đang phát triển" },
    { value: "active", label: "Đang hoạt động" },
    { value: "discontinued", label: "Ngừng sản xuất" }
  ],
  formulationStatuses: [
    { value: "draft", label: "Nháp" },
    { value: "approved", label: "Đã phê duyệt" },
    { value: "obsolete", label: "Lỗi thời" }
  ],
  standardStatuses: [
    { value: "draft", label: "Nháp" },
    { value: "review", label: "Đang xem xét" },
    { value: "approved", label: "Đã phê duyệt" },
    { value: "obsolete", label: "Lỗi thời" }
  ],
  inventoryTypes: [
    { value: "chemical", label: "Hóa chất" },
    { value: "equipment", label: "Thiết bị" },
    { value: "reference_standard", label: "Chất chuẩn" }
  ],
  inventoryStatuses: [
    { value: "active", label: "Đang hoạt động" },
    { value: "depleted", label: "Đã cạn kiệt" },
    { value: "expired", label: "Đã hết hạn" },
    { value: "maintenance", label: "Đang bảo trì" }
  ],
  testRequestStatuses: [
    { value: "pending", label: "Đang chờ" },
    { value: "in_progress", label: "Đang thực hiện" },
    { value: "completed", label: "Đã hoàn thành" },
    { value: "cancelled", label: "Đã hủy" }
  ],
  testAssignmentStatuses: [
    { value: "assigned", label: "Đã phân công" },
    { value: "in_progress", label: "Đang thực hiện" },
    { value: "completed", label: "Đã hoàn thành" },
    { value: "verified", label: "Đã xác nhận" },
    { value: "rejected", label: "Đã từ chối" }
  ]
};

// Chart colors
export const CHART_COLORS = {
  primary: {
    borderColor: "#0ea5e9",
    backgroundColor: "rgba(14, 165, 233, 0.1)",
    pointBackgroundColor: "#0ea5e9"
  },
  secondary: {
    borderColor: "#14b8a6",
    backgroundColor: "rgba(20, 184, 166, 0.1)",
    pointBackgroundColor: "#14b8a6"
  },
  success: "#10b981",
  danger: "#ef4444",
  warning: "#f59e0b",
  info: "#3b82f6"
};

// Mock data for development
export const MOCK_DATA = {
  chartPeriods: ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9"],
  testRequestCounts: [18, 22, 19, 24, 25, 32, 28, 24, 24],
  formulationCounts: [10, 8, 12, 11, 14, 12, 16, 17, 13],
  passRate: [92, 8]
};
