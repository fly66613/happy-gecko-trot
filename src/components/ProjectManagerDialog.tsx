import { useState, useEffect } from "react";
import { Project } from "@/types";
import { useProjectMutations } from "@/hooks/useProjectMutations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ProjectManagerDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onClose: () => void;
  project: Project | null; // The project to edit, or null for new
}

export function ProjectManagerDialog({ isOpen, onOpenChange, onClose, project }: ProjectManagerDialogProps) {
  const { createProject, updateProject, isCreatingProject, isUpdatingProject } = useProjectMutations();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (project) {
        setName(project.name);
        setDescription(project.description || "");
      } else {
        setName("");
        setDescription("");
      }
    }
  }, [isOpen, project]);

  const handleSave = () => {
    if (!name.trim()) return;
    const onSettled = () => {
      onOpenChange(false);
      onClose();
    };

    if (project) {
      updateProject({ id: project.id, name, description: description.trim() || null }, { onSettled });
    } else {
      createProject({ name, description: description.trim() || null }, { onSettled });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? "Редактировать проект" : "Создать проект"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="name">Название проекта</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Описание (необязательно)</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Краткое описание проекта..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={handleSave} disabled={isCreatingProject || isUpdatingProject}>
            {isCreatingProject || isUpdatingProject ? "Сохранение..." : "Сохранить"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}