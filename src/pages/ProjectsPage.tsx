import { ProjectManager } from "@/components/settings/ProjectManager";

export default function ProjectsPage() {
  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <h1 className="text-3xl font-bold">Управление проектами</h1>
      <ProjectManager />
    </div>
  );
}