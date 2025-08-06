import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Settings, User as UserIcon, FolderOpen, Users, MessageSquare, Hammer } from "lucide-react"; // Добавлен Hammer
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
import { Skeleton } from "./ui/skeleton";
import { useUnreadMessages } from './UnreadMessagesProvider';

export function Layout() {
  const { signOut, user, profile, loading: authLoading } = useAuth();
  const { unreadCount } = useUnreadMessages();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const displayGreetingName = profile?.first_name || user?.email || "Пользователь";
  const displayFullName = profile?.last_name && profile?.first_name
    ? `${profile.last_name} ${profile.first_name}`
    : profile?.first_name || user?.email || "Пользователь";

  return (
    <div className="flex h-screen w-full flex-col bg-muted/40">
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
            to="/projects"
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <FolderOpen className="h-5 w-5" />
            <span>Проекты</span>
          </NavLink>
          <NavLink
            to="/users"
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <Users className="h-5 w-5" />
            <span>Пользователи</span>
          </NavLink>
          <NavLink
            to="/messenger"
            className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
          >
            <MessageSquare className="h-5 w-5" />
            <span>Мессенджер</span>
            {unreadCount > 0 && (
              <span className="ml-1 h-2 w-2 rounded-full bg-red-600" />
            )}
          </NavLink>
          {profile?.is_admin && ( // Условное отображение для администраторов
            <NavLink
              to="/admin-tools"
              className={({ isActive }) => cn("flex items-center gap-2 transition-colors hover:text-foreground", isActive ? "text-foreground font-semibold" : "text-muted-foreground")}
            >
              <Hammer className="h-5 w-5" />
              <span>Админ-панель</span>
            </NavLink>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {authLoading ? (
            <Skeleton className="h-6 w-32" />
          ) : (
            <h2 className="text-lg font-semibold text-foreground">
              Привет, {displayGreetingName}!
            </h2>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  {profile?.avatar_url && (
                    <AvatarImage src={profile.avatar_url} alt={displayGreetingName} />
                  )}
                  <AvatarFallback>
                    <UserIcon className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuItem className="flex flex-col items-start space-y-1">
                <p className="text-sm font-medium leading-none">{displayFullName}</p>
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
      <main className="flex-1 bg-background">
        <Outlet />
      </main>
    </div>
  );
}