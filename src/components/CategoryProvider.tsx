import { createContext, useContext, ReactNode, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Category } from '@/types';
import { useAuth } from './Auth';
import { useCategoryMutations } from '@/hooks/useCategoryMutations';

interface CategoryContextType {
  categories: Category[];
  isLoading: boolean;
  createCategory: (newCategory: Omit<Category, "id" | "user_id">) => void;
  updateCategory: (args: { updatedCategory: Pick<Category, "id" | "name" | "color">; originalName: string; }) => void;
  deleteCategory: (categoryToDelete: Category) => void;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const { createDefaultCategories, ...mutations } = useCategoryMutations();

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['categories', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return data || [];
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (user && !isLoading && categories.length === 0) {
      const defaultsCreated = localStorage.getItem(`defaults_created_${user.id}`);
      if (!defaultsCreated) {
        createDefaultCategories();
        localStorage.setItem(`defaults_created_${user.id}`, 'true');
      }
    }
  }, [user, isLoading, categories, createDefaultCategories]);

  const value = useMemo(() => ({
    categories,
    isLoading,
    ...mutations,
  }), [categories, isLoading, mutations]);

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
};

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};