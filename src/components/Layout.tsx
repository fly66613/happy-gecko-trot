import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Calendar, LayoutDashboard, LogOut, Settings, User as UserIcon } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";
import { useAuth } from "./Auth";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "./ui/skeleton"; // Импортируем Skeleton

export function Layout() {
  const { signOut, user, profile, loading: authLoading } = useAuth(); // Получаем authLoading
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const displayUserName = profile?.first_name || user?.email || "Пользователь";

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
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {authLoading ? (
            <Skeleton className="h-6 w-32" /> // Скелетон для приветствия во время загрузки
          ) : (
            <h2 className="text-lg font-semibold text-foreground">
              Привет, {displayUserName}!
            </h2>
          )}
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  {profile?.avatar_url && (
                    <AvatarImage src={profile.avatar_url} alt={displayUserName} />
                  )}
                  <AvatarFallback>
                    <UserIcon className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuItem className="flex flex-col items-start space-y-1">
                <p className="text-sm font-medium leading-none">{displayUserName}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.email}
                </p>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                <span>Настройки</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Выйти</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <main className="flex-1 p-4 pt-0 sm:p-6 sm:pt-0">
        <Outlet />
      </main>
    </div>
  );
}