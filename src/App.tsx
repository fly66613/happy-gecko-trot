import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import NotFound from "./pages/NotFound";
import { ThemeProvider, useTheme } from "next-themes";
import { Layout } from "./components/Layout";
import DashboardPage from "./pages/DashboardPage";
import { AuthProvider, useAuth } from "./components/Auth";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import SettingsPage from "./pages/SettingsPage";
import { CategoryProvider } from "./components/CategoryProvider";
import { ProjectProvider } from "./components/ProjectProvider";
import { useEffect } from "react";
import { requestNotificationPermissions } from "./utils/notifications";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailsPage from "./pages/ProjectDetailsPage";
import UsersPage from "./pages/UsersPage";
import MessengerPage from "./pages/MessengerPage";
import { UnreadMessagesProvider } from "./components/UnreadMessagesProvider";
import { supabase } from "./lib/supabase"; // Импортируем supabase

const queryClient = new QueryClient();

// Определение доступных цветовых тем
const themeColors = {
  blue: {
    light: { primary: "222.2 47.4% 11.2%", foreground: "210 40% 98%" },
    dark: { primary: "210 40% 98%", foreground: "222.2 47.4% 11.2%" },
  },
  green: {
    light: { primary: "142.1 76.3% 36.8%", foreground: "355.7 100% 97.3%" },
    dark: { primary: "142.1 76.3% 36.8%", foreground: "355.7 100% 97.3%" },
  },
  purple: {
    light: { primary: "270 70% 40%", foreground: "0 0% 100%" },
    dark: { primary: "270 70% 60%", foreground: "0 0% 100%" },
  },
  orange: {
    light: { primary: "30 80% 50%", foreground: "0 0% 100%" },
    dark: { primary: "30 80% 60%", foreground: "0 0% 100%" },
  },
  red: {
    light: { primary: "0 84.2% 60.2%", foreground: "210 40% 98%" },
    dark: { primary: "0 62.8% 30.6%", foreground: "210 40% 98%" },
  },
  yellow: {
    light: { primary: "42 94% 48%", foreground: "222.2 47.4% 11.2%" },
    dark: { primary: "42 94% 60%", foreground: "222.2 47.4% 11.2%" },
  },
  cyan: {
    light: { primary: "188 92% 43%", foreground: "0 0% 100%" },
    dark: { primary: "188 92% 60%", foreground: "222.2 47.4% 11.2%" },
  },
  gray: {
    light: { primary: "217 9% 46%", foreground: "0 0% 100%" },
    dark: { primary: "217 9% 60%", foreground: "210 40% 98%" },
  },
  pink: {
    light: { primary: "329 82% 60%", foreground: "0 0% 100%" },
    dark: { primary: "329 82% 70%", foreground: "222.2 47.4% 11.2%" },
  },
  indigo: {
    light: { primary: "239 82% 66%", foreground: "0 0% 100%" },
    dark: { primary: "239 82% 75%", foreground: "222.2 47.4% 11.2%" },
  },
};

const AppContent = () => {
  const { profile } = useAuth();
  const { theme } = useTheme();

  useEffect(() => {
    const selectedThemeName = profile?.theme_color || 'blue';
    const currentMode = theme === 'dark' ? 'dark' : 'light';
    const colors = themeColors[selectedThemeName]?.[currentMode] || themeColors.blue[currentMode];

    document.documentElement.style.setProperty('--theme-primary-light', colors.primary);
    document.documentElement.style.setProperty('--theme-primary-foreground-light', colors.foreground);
    document.documentElement.style.setProperty('--theme-primary-dark', colors.primary);
    document.documentElement.style.setProperty('--theme-primary-foreground-dark', colors.foreground);
  }, [profile?.theme_color, theme]);

  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  // ВРЕМЕННЫЙ СЛУШАТЕЛЬ ДЛЯ ДИАГНОСТИКИ REALTIME
  useEffect(() => {
    console.log("App.tsx: Setting up temporary Realtime listener for messages.");
    const channel = supabase
      .channel('temp_messages_listener')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          console.log('App.tsx: TEMPORARY REALTIME LISTENER RECEIVED MESSAGE INSERT:', payload);
        }
      )
      .subscribe();

    return () => {
      console.log("App.tsx: Unsubscribing temporary Realtime listener.");
      supabase.removeChannel(channel);
    };
  }, []); // Пустой массив зависимостей, чтобы слушатель подписывался только один раз

  return (
    <>
      <Toaster />
      <Sonner />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        
        <Route element={<ProtectedRoute />}>
          <Route element={
            <CategoryProvider>
              <ProjectProvider>
                <UnreadMessagesProvider>
                  <Layout />
                </UnreadMessagesProvider>
              </ProjectProvider>
            </CategoryProvider>
          }>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="projects/:projectId" element={<ProjectDetailsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="messenger" element={<MessengerPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;