import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Calendar, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";
import { useAuth } from "./Auth";
import { Button } from "./ui/button";

export function Layout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6 py-2">
        <nav className="flex items-center gap-6 text-sm font-medium">
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Дашборд</span>
          </NavLink>
          <NavLink
            to="/calendar"
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <Calendar className="h-5 w-5" />
            <span>Календарь</span>
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <Settings className="h-5 w-5" />
            <span>Настройки</span>
          </NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="h-5 w-5" />
            <span className="sr-only">Выйти</span>
          </Button>
        </div>
      </header>
      <main className="flex-1 p-4 pt-0 sm:p-6 sm:pt-0">
        <Outlet />
      </main>
    </div>
  );
}