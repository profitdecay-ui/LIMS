import React from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  LayoutDashboard, 
  Beaker, 
  ClipboardCheck, 
  PackageOpen, 
  FileSpreadsheet, 
  Brain, 
  BarChart3, 
  Users, 
  Settings, 
  LogOut,
  ClipboardList,
  Moon,
  Sun
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();
  const { theme, setTheme } = useTheme();

  const handleLogout = () => {
    logoutMutation.mutate();
  };
  
  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const getInitials = (name?: string) => {
    if (!name) return '';
    
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };

  // Dynamically determine which nav items to show based on user role
  const getNavItems = () => {
    // Default items that everyone can see
    const mainGroup = {
      group: "Main",
      items: [
        { 
          name: "Dashboard", 
          icon: <LayoutDashboard className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/" 
        }
      ]
    };
    
    // Add Research & Development section based on team and admin status
    const researchItems = [];
    
    if (user?.team === 'research' || user?.role === 'admin') {
      researchItems.push(
        { 
          name: "Product Management", 
          icon: <Beaker className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/products" 
        },
        { 
          name: "Formulation Management", 
          icon: <FileSpreadsheet className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/formulation-management" 
        },
        { 
          name: "Stability Studies", 
          icon: <ClipboardList className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/stability/studies" 
        }
      );
      
      // Add research section to main group
      mainGroup.items.push(...researchItems);
    }
    
    if (user?.team === 'testing' || user?.role === 'admin' || user?.position === 'manager') {
      mainGroup.items.push(
        { 
          name: "Standards", 
          icon: <ClipboardCheck className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/standards" 
        },
        { 
          name: "Test Requests", 
          icon: <FileSpreadsheet className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/test-requests" 
        },
        { 
          name: "Testing Workflow", 
          icon: <Beaker className="mr-3 h-5 w-5 text-neutral-500" />, 
          path: "/test-workflow" 
        }
      );
    }
    
    // Inventory section
    mainGroup.items.push(
      { 
        name: "Inventory", 
        icon: <PackageOpen className="mr-3 h-5 w-5 text-neutral-500" />, 
        path: "/inventory" 
      }
    );
    
    const result = [mainGroup];
    
    // Tools section - only for managers, research team, or admins
    if (user?.role === 'admin' || user?.position === 'manager' || 
        user?.team === 'research') {
      result.push({
        group: "Tools",
        items: [
          { 
            name: "AI Analysis", 
            icon: <Brain className="mr-3 h-5 w-5 text-neutral-500" />, 
            path: "/ai-analysis" 
          },
          { 
            name: "Reports", 
            icon: <BarChart3 className="mr-3 h-5 w-5 text-neutral-500" />, 
            path: "/reports" 
          },
        ]
      });
    }
    
    // Admin section - only for admins
    if (user?.role === 'admin') {
      result.push({
        group: "Admin",
        items: [
          { 
            name: "Users", 
            icon: <Users className="mr-3 h-5 w-5 text-neutral-500" />, 
            path: "/users" 
          },
          { 
            name: "Settings", 
            icon: <Settings className="mr-3 h-5 w-5 text-neutral-500" />, 
            path: "/settings" 
          },
        ]
      });
    }
    
    return result;
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 border-r border-border h-screen flex-shrink-0 bg-background text-foreground overflow-hidden flex flex-col z-40">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h1 className="text-xl font-semibold text-primary">LabStandards</h1>
        <ThemeToggle />
      </div>
      
      {user && (
        <div className="flex items-center p-4 border-b border-border">
          <Avatar className="h-10 w-10 mr-3">
            <AvatarImage src={user.avatarUrl || ""} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {getInitials(user.fullName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-sm">{user.fullName}</p>
            <p className="text-xs text-muted-foreground capitalize">{user.team || ''} {user.position || ''}</p>
          </div>
        </div>
      )}
      
      <nav className="flex-1 overflow-y-auto py-2">
        {navItems.map((group, groupIndex) => (
          <div key={groupIndex}>
            <div className="px-3 mb-2">
              <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                {group.group}
              </h2>
            </div>
            
            {group.items.map((item, itemIndex) => {
              // Check if current location starts with this path (for nested routes)
              const isExactMatch = location === item.path;
              const isInRoute = location.startsWith(item.path) && item.path !== '/';
              const isActive = isExactMatch || isInRoute;
              
              return (
                <Link 
                  key={itemIndex}
                  href={item.path}
                  className={cn(
                    "flex items-center px-3 py-2 text-sm hover:bg-accent transition-colors",
                    isActive 
                      ? "border-l-4 border-primary bg-accent/50 text-primary font-medium" 
                      : "text-foreground"
                  )}
                >
                  {React.cloneElement(item.icon, {
                    className: cn(
                      "mr-3 h-5 w-5",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )
                  })}
                  {item.name}
                </Link>
              );
            })}
            
            {groupIndex < navItems.length - 1 && (
              <div className="my-2">
                <Separator />
              </div>
            )}
          </div>
        ))}
      </nav>
      
      <div className="p-4 border-t border-border">
        <Button 
          variant="ghost" 
          className="w-full justify-start hover:text-primary hover:bg-accent"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
