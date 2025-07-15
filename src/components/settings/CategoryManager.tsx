import { useState } from "react";
import { Category } from "@/types";
import { useCategories } from "@/components/CategoryProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Edit, Trash2, Check } from "lucide-react"; // Добавлен Check
import { Skeleton } from "../ui/skeleton";
import { cn, getContrastColor } from "@/lib/utils"; // Импорт getContrastColor

// Предопределенные цвета для быстрого выбора
const predefinedColors = [
  "#22c55e", // Green
  "#3b82f6", // Blue
  "#eab308", // Yellow
  "#ef4444", // Red
  "#8b5cf6", // Purple
  "#f97316", // Orange
  "#06b6d4", // Cyan
  "#6b7280", // Gray
  "#ec4899", // Pink
  "#10b981", // Emerald
  "#6366f1", // Indigo
  "#0ea5e9", // Sky Blue (новый цвет)
];

export function CategoryManager() {
  const { categories, isLoading, createCategory, updateCategory, deleteCategory } = useCategories();
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#aabbcc");
  const [originalName, setOriginalName] = useState("");

  const handleOpenDialog = (category: Category | null) => {
    setEditingCategory(category);
    if (category) {
      setName(category.name);
      setColor(category.color);
      setOriginalName(category.name);
    } else {
      setName("");
      // Устанавливаем случайный цвет из предопределенных, если нет категорий, или просто случайный
      setColor(predefinedColors[Math.floor(Math.random() * predefinedColors.length)]);
      setOriginalName("");
    }
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    if (editingCategory) {
      updateCategory({ updatedCategory: { id: editingCategory.id, name, color }, originalName });
    } else {
      createCategory({ name, color });
    }
    setDialogOpen(false);
  };

  return (
    <>
      <Card className="bg-transparent shadow-none border-none">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Категории</CardTitle>
              <CardDescription>Управляйте своими категориями задач.</CardDescription>
            </div>
            <Button size="sm" onClick={() => handleOpenDialog(null)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Добавить
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {isLoading ? (
              <>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </>
            ) : categories.length > 0 ? (
              categories.map((category) => (
                <div key={category.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full border" style={{ backgroundColor: category.color }} />
                    <span className="font-medium">{category.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(category)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteCategory(category)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">У вас пока нет категорий.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Редактировать категорию" : "Создать категорию"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="name">Название</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Цвет</Label>
              <div className="flex items-center gap-2">
                {/* Стандартный выбор цвета */}
                <Input id="color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="p-1 h-10 w-14" />
                {/* Поле для отображения HEX-кода и ручного ввода */}
                <Input type="text" value={color} onChange={(e) => setColor(e.target.value)} className="flex-1" />
              </div>
              <div className="flex gap-2 mt-2 overflow-x-auto pb-2"> {/* Изменено для одной линии с прокруткой */}
                {predefinedColors.map((predefinedColor) => (
                  <Button
                    key={predefinedColor}
                    variant="outline"
                    size="icon"
                    className={cn(
                      "h-8 w-8 rounded-full border-2 flex-shrink-0", // Добавлен flex-shrink-0
                      color === predefinedColor && "border-primary"
                    )}
                    style={{ backgroundColor: predefinedColor }}
                    onClick={() => setColor(predefinedColor)}
                  >
                    {color === predefinedColor && (
                      <Check className="h-4 w-4" style={{ color: getContrastColor(predefinedColor) }} />
                    )}
                    <span className="sr-only">{predefinedColor}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleSave}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}