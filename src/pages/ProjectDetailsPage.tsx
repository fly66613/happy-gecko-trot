import { useParams, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useProjects } from "@/components/ProjectProvider";
import { useTasks } from "@/hooks/useTasks";
import { TaskSection } from "@/components/TaskSection";
import { TaskDialog } from "@/components/TaskDialog";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { TaskWithDate } from "@/types";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { projects, isLoading: isLoadingProjects } = useProjects();
  const { tasks: allTasks, isLoading: isLoadingTasks } = useTasks();

  const [isTaskDialogOpen, setTaskDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDate | null>(null);

  const project = useMemo(() => {
    return projects.find(p => p.id === projectId);
  }, [projects, projectId]);

  const projectTasks = useMemo(() => {
    if (!projectId) return [];
    return allTasks.filter(task => task.project_id === projectId);
  }, [allTasks, projectId]);

  const activeProjectTasks = useMemo(() => {
    return projectTasks.filter(t => !t.completed);
  }, [projectTasks]);

  const completedProjectTasks = useMemo(() => {
    return projectTasks.filter(t => t.completed);
  }, [projectTasks]);

  const handleEditTask = (task: TaskWithDate) => {
    setSelectedTask(task);
    setTaskDialogOpen(true);
  };

  const handleDeleteTask = (task: TaskWithDate) => {
    setSelectedTask(task);
    setDeleteDialogOpen(true);
  };

  const handleDialogClose = () => {
    setSelectedTask(null);
    setTaskDialogOpen(false);
    setDeleteDialogOpen(false);
  };

  if (isLoadingProjects || isLoadingTasks) {
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-24 w-full mb-6" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <h1 className="text-3xl font-bold">Проект не найден</h1>
        <Button onClick={() => navigate('/projects')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Вернуться к проектам
        </Button>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{project.name}</h1>
          {project.description && <p className="text-muted-foreground">{project.description}</p>}
        </div>
        <Button onClick={() => { setSelectedTask(null); setTaskDialogOpen(true); }} className="ml-auto">
          <PlusCircle className="mr-2 h-4 w-4" />
          Добавить задачу
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <TaskSection title="Активные задачи" tasks={activeProjectTasks} isLoading={isLoadingTasks} onEdit={handleEditTask} onDelete={handleDeleteTask} />
        <TaskSection title="Завершенные задачи" tasks={completedProjectTasks} isLoading={isLoadingTasks} onEdit={handleEditTask} onDelete={handleDeleteTask} />
      </div>

      <TaskDialog
        isOpen={isTaskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        onClose={handleDialogClose}
        task={selectedTask}
      />
      <DeleteConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onClose={handleDialogClose}
        task={selectedTask}
      />
    </div>
  );
}