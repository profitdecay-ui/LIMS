import React, { useState, useCallback } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { User, Bell, Search, Menu, ChevronDown } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface TopbarProps {
  onMenuToggle: () => void;
}

const Topbar: React.FC<TopbarProps> = ({ onMenuToggle }) => {
  const { user, logoutMutation } = useAuth();
  const [notificationCount] = useState(3);
  
  const handleLogout = useCallback(() => {
    logoutMutation.mutate();
  }, [logoutMutation]);

  return (
    <header className="bg-background border-b border-border flex items-center justify-between px-6 py-4">
      <div className="flex items-center md:hidden">
        <button 
          className="text-foreground focus:outline-none" 
          onClick={onMenuToggle}
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>
      
      <div className="relative w-64 hidden md:block">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-4 w-4 text-muted-foreground" />
        </span>
        <input 
          type="text" 
          placeholder="Tìm kiếm..." 
          className="bg-muted/50 rounded-lg pl-10 pr-4 py-2 w-full focus:outline-none focus:ring-2 focus:ring-primary-500 text-foreground"
        />
      </div>
      
      <div className="flex items-center space-x-4">
        <ThemeToggle />
        
        <button className="text-foreground relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs">
              {notificationCount}
            </span>
          )}
        </button>
        
        <div className="border-l border-border h-6 mx-2"></div>
        
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center hover:bg-muted rounded-lg px-2 py-1 transition-colors duration-200">
                <Avatar className="h-8 w-8 mr-2">
                  <AvatarImage src={user.avatarUrl !== null ? user.avatarUrl : ''} alt={user.fullName || ''} />
                  <AvatarFallback>{user.fullName ? user.fullName.charAt(0) : ''}</AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-foreground">{user.fullName}</p>
                  <p className="text-xs text-muted-foreground">Quản lý</p>
                </div>
                <ChevronDown className="ml-2 h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profile" className="cursor-pointer w-full">
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings" className="cursor-pointer w-full">
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={handleLogout} 
                className="text-destructive focus:text-destructive cursor-pointer"
              >
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link href="/auth" className="flex items-center text-foreground">
            <User className="h-5 w-5 mr-2" />
            <span className="text-sm font-medium">Login</span>
          </Link>
        )}
      </div>
    </header>
  );
};

export default Topbar;
