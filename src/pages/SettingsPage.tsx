import { useState, useEffect } from "react";
import { useAuth } from "@/components/Auth";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { useProfileMutations } from "@/hooks/useProfileMutations";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, X } from "lucide-react";
import { ImageCropperDialog } from "@/components/ImageCropperDialog";
import { DashboardSettings } from "@/components/settings/DashboardSettings";
import { ThemeColorPicker } from "@/components/settings/ThemeColorPicker";
import { ProjectManager } from "@/components/settings/ProjectManager"; // Импорт ProjectManager

export default function SettingsPage() {
  const { user, signOut, profile, loading: authLoading } = useAuth();
  const { updateProfile, isUpdatingProfile } = useProfileMutations();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(profile?.first_name || "");
  const [lastName, setLastName] = useState(profile?.last_name || "");
  const [patronymic, setPatronymic] = useState(profile?.patronymic || "");
  const [position, setPosition] = useState(profile?.position || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [avatarFile, setAvatarFile] = useState<File | Blob | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);

  // Состояния для диалога обрезки
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [imageSrcForCropper, setImageSrcForCropper] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || "");
      setLastName(profile.last_name || "");
      setPatronymic(profile.patronymic || "");
      setPosition(profile.position || "");
      setPhone(profile.phone || "");
      setAvatarFile(null); // Reset file input on profile load
      setRemoveAvatar(false); // Reset remove flag
    }
  }, [profile]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleSaveProfile = () => {
    updateProfile({
      updates: {
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        patronymic: patronymic.trim() || null,
        position: position.trim() || null,
        phone: phone.trim() || null,
      },
      avatarFile,
      removeAvatar,
    });
  };

  const clearAvatarFile = () => {
    setAvatarFile(null);
    const fileInput = document.getElementById('avatar-input') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const handleRemoveExistingAvatar = () => {
    setRemoveAvatar(true);
    clearAvatarFile();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrcForCropper(reader.result as string);
        setIsCropperOpen(true);
      });
      reader.readAsDataURL(file);
      setRemoveAvatar(false); // Если выбран новый файл, отменяем удаление
    }
  };

  const handleCroppedImage = (blob: Blob) => {
    setAvatarFile(blob);
    // Очищаем оригинальный input file, чтобы он не показывал старое имя файла
    const fileInput = document.getElementById('avatar-input') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Настройки</h1>
      <div className="grid gap-6 lg:grid-cols-4 items-start">
        {/* Первый столбец: Профиль (1/4 ширины) */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="bg-transparent shadow-none">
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
                <Label htmlFor="avatar">Аватар</Label>
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    {profile?.avatar_url && !removeAvatar && !avatarFile ? (
                      <AvatarImage src={profile.avatar_url} alt="Аватар пользователя" />
                    ) : avatarFile instanceof Blob ? (
                      <AvatarImage src={URL.createObjectURL(avatarFile)} alt="Предварительный просмотр аватара" />
                    ) : (
                      <AvatarFallback>
                        <User className="h-10 w-10 text-muted-foreground" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="flex flex-col gap-2 flex-1">
                    {avatarFile ? (
                      <div className="flex items-center justify-between text-sm p-2 bg-muted rounded-md">
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {avatarFile instanceof File ? avatarFile.name : "обрезанное изображение"}
                          </span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={clearAvatarFile}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Input id="avatar-input" type="file" accept="image/*" onChange={handleFileChange} className="bg-transparent" />
                    )}
                    {profile?.avatar_url && !removeAvatar && !avatarFile && (
                      <Button variant="outline" size="sm" onClick={handleRemoveExistingAvatar}>
                        Удалить аватар
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Фамилия</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ваша фамилия"
                  className="bg-transparent"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="firstName">Имя</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ваше имя"
                  className="bg-transparent"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="patronymic">Отчество (необязательно)</Label>
                <Input
                  id="patronymic"
                  value={patronymic}
                  onChange={(e) => setPatronymic(e.target.value)}
                  placeholder="Ваше отчество"
                  className="bg-transparent"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="position">Должность</Label>
                <Input
                  id="position"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="Ваша должность"
                  className="bg-transparent"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ваш номер телефона"
                  className="bg-transparent"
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
        </div>
        {/* Остальные настройки, теперь каждая в своей колонке */}
        <div className="space-y-6 lg:col-span-1">
          <ThemeColorPicker />
        </div>
        <div className="space-y-6 lg:col-span-1">
          <CategoryManager />
        </div>
        <div className="space-y-6 lg:col-span-1">
          <ProjectManager /> {/* Добавлен ProjectManager */}
          <DashboardSettings />
        </div>
      </div>

      {imageSrcForCropper && (
        <ImageCropperDialog
          isOpen={isCropperOpen}
          onOpenChange={setIsCropperOpen}
          imageSrc={imageSrcForCropper}
          onCroppedImage={handleCroppedImage}
        />
      )}
    </div>
  );
}