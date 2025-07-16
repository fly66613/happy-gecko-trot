import { createContext, useContext, ReactNode, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Project } from '@/types';
import { useAuth } from './Auth';
import { useProjectMutations } from '@/hooks/useProjectMutations';

interface ProjectContextType {
  projects: Project[];
  isLoading: boolean;
  createProject: (newProject: Omit<Project, "id" | "user_id" | "created_at">) => void;
  updateProject: (updatedProject: Pick<Project, "id" | "name" | "description">) => void;
  deleteProject: (projectToDelete: Project) => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const { createProject, updateProject, deleteProject, isCreatingProject, isUpdatingProject, isDeletingProject } = useProjectMutations();

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return data || [];
    },
    enabled: !!user,
  });

  const value = useMemo(() => ({
    projects,
    isLoading,
    createProject,
    updateProject,
    deleteProject,
    isCreatingProject,
    isUpdatingProject,
    isDeletingProject,
  }), [projects, isLoading, createProject, updateProject, deleteProject, isCreatingProject, isUpdatingProject, isDeletingProject]);

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
};