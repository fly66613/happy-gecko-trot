import { useState, useEffect } from "react";
import { useAuth } from "@/components/Auth";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { useProfileMutations } from "@/hooks/useProfileMutations";

export default function SettingsPage() {
  const { user, signOut, profile, loading: authLoading } = useAuth();
  const { updateProfile, isUpdatingProfile } = useProfileMutations();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(profile?.first_name || "");
  const [lastName, setLastName] = useState(profile?.last_name || "");
  const [patronymic, setPatronymic] = useState(profile?.patronymic || "");
  const [position, setPosition] = useState(profile?.position || "");
  const [phone, setPhone] = useState(profile?.phone || "");

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || "");
      setLastName(profile.last_name || "");
      setPatronymic(profile.patronymic || "");
      setPosition(profile.position || "");
      setPhone(profile.phone || "");
    }
  }, [profile]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleSaveProfile = () => {
    updateProfile({
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      patronymic: patronymic.trim() || null,
      position: position.trim() || null,
      phone: phone.trim() || null,
    });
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
              <div className="flex items-center justify-start gap-2">
                <span className="text-muted-foreground">Email:</span>
                <span className="font-medium">{user?.email}</span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Фамилия</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ваша фамилия"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="firstName">Имя</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ваше имя"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="patronymic">Отчество (необязательно)</Label>
                <Input
                  id="patronymic"
                  value={patronymic}
                  onChange={(e) => setPatronymic(e.target.value)}
                  placeholder="Ваше отчество"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="position">Должность</Label>
                <Input
                  id="position"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="Ваша должность"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ваш номер телефона"
                />
              </div>

              <Button
                onClick={handleSaveProfile}
                disabled={isUpdatingProfile || authLoading}
                className="w-full"
              >
                {isUpdatingProfile ? "Сохранение..." : "Сохранить профиль"}
              </Button>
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
          {/* CategoryManager теперь находится в той же колонке, после блока "Внешний вид" */}
          <CategoryManager />
        </div>
        {/* Вторая колонка теперь может быть пустой или содержать другие элементы */}
        <div></div>
      </div>
    </div>
  );
}