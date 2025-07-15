import { useAuth } from "@/components/Auth";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Настройки</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Профиль</CardTitle>
              <CardDescription>Ваша информация о профиле.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-end gap-2"> {/* Изменено на justify-end и добавлен gap */}
                <span className="text-muted-foreground">Email:</span> {/* Добавил двоеточие для ясности */}
                <span className="font-medium">{user?.email}</span>
              </div>
              <Button onClick={handleLogout} variant="outline" className="w-full">Выйти из аккаунта</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Внешний вид</CardTitle>
              <CardDescription>Настройте внешний вид приложения.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between pt-6">
              <span className="font-medium">Тема приложения</span>
              <ThemeToggle />
            </CardContent>
          </Card>
        </div>
        <CategoryManager />
      </div>
    </div>
  );
}