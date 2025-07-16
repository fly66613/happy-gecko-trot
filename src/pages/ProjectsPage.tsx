import { useState } from "react";
import { Project } from "@/types";
import { useProjects } from "@/components/ProjectProvider";
import { useProjectMutations } from "@/hooks/useProjectMutations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Edit, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectManagerDialog } from "@/components/ProjectManagerDialog";
import { Link } from "react-router-dom";

export default function ProjectsPage() {
  const { projects, isLoading } = useProjects();
  const { deleteProject } = useProjectMutations();

  const [isProjectDialogOpen, setProjectDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const handleOpenCreateDialog = () => {
    setSelectedProject(null);
    setProjectDialogOpen(true);
  };

  const handleOpenEditDialog = (project: Project) => {
    setSelectedProject(project);
    setProjectDialogOpen(true);
  };

  const handleDialogClose = () => {
    setSelectedProject(null);
    setProjectDialogOpen(false);
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Мои Проекты</h1>
        <Button size="sm" onClick={handleOpenCreateDialog}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Новый проект
        </Button>
      </div>

      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Список проектов</CardTitle>
          <CardDescription>Нажмите на проект, чтобы просмотреть его задачи.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {isLoading ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : projects.length > 0 ? (
              projects.map((project) => (
                <div key={project.id} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                  <Link to={`/projects/${project.id}`} className="flex-1 flex flex-col gap-1 pr-4">
                    <span className="font-medium text-lg">{project.name}</span>
                    {project.description && <p className="text-sm text-muted-foreground line-clamp-1">{project.description}</p>}
                  </Link>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); handleOpenEditDialog(project); }}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); deleteProject(project); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">У вас пока нет проектов. Создайте первый!</p>
            )}
          </div>
        </CardContent>
      </Card>

      <ProjectManagerDialog
        isOpen={isProjectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        onClose={handleDialogClose}
        project={selectedProject}
      />
    </div>
  );
}