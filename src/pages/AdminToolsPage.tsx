import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, XCircle, RefreshCw, Database, HardDrive, Users, MessageSquare, ListTodo, FolderOpen, Settings } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { useAuth } from "@/components/Auth";
import { Skeleton } from "@/components/ui/skeleton";
import { UserManagement } from "@/components/admin/UserManagement";
import { DatabaseStats } from "@/components/admin/DatabaseStats";
import { StorageMonitor } from "@/components/admin/StorageMonitor";
import { ActivityLog } from "@/components/admin/ActivityLog";

interface CheckResult {
  status: 'success' | 'error' | 'loading';
  message: string;
  details?: string;
}

const initialCheckResults: Record<string, CheckResult> = {
  databaseConnection: { status: 'loading', message: 'Проверка подключения к базе данных...' },
  profilesTable: { status: 'loading', message: 'Проверка таблицы профилей...' },
  categoriesTable: { status: 'loading', message: 'Проверка таблицы категорий...' },
  remindersTable: { status: 'loading', message: 'Проверка таблицы задач...' },
  projectsTable: { status: 'loading', message: 'Проверка таблицы проектов...' },
  conversationsTable: { status: 'loading', message: 'Проверка таблицы бесед...' },
  messagesTable: { status: 'loading', message: 'Проверка таблицы сообщений...' },
  conversationParticipantsTable: { status: 'loading', message: 'Проверка таблицы участников бесед...' },
  avatarsBucket: { status: 'loading', message: 'Проверка хранилища аватаров...' },
  taskAttachmentsBucket: { status: 'loading', message: 'Проверка хранилища вложений задач...' },
  chatAttachmentsBucket: { status: 'loading', message: 'Проверка хранилища вложений чата...' },
};

export default function AdminToolsPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [checkResults, setCheckResults] = useState<Record<string, CheckResult>>(initialCheckResults);
  const [isChecking, setIsChecking] = useState(false);

  const updateResult = (key: string, result: Partial<CheckResult>) => {
    setCheckResults(prev => ({
      ...prev,
      [key]: { ...prev[key], ...result }
    }));
  };

  const runSystemCheck = async () => {
    setIsChecking(true);
    setCheckResults(initialCheckResults); // Reset results

    if (!user || !profile?.is_admin) {
      showError("У вас нет прав администратора для выполнения этой проверки.");
      setIsChecking(false);
      return;
    }

    // 1. Database Connection
    try {
      const { data, error } = await supabase.from('profiles').select('id').limit(1);
      if (error) throw error;
      updateResult('databaseConnection', { status: 'success', message: 'Подключение к базе данных: ОК' });
    } catch (err: any) {
      updateResult('databaseConnection', { status: 'error', message: 'Подключение к базе данных: Ошибка', details: err.message });
      showError(`Ошибка подключения к БД: ${err.message}`);
      setIsChecking(false);
      return;
    }

    // Helper to check table access and count
    const checkTable = async (tableName: string, key: string) => {
      updateResult(key, { status: 'loading', message: `Проверка таблицы ${tableName}...` });
      try {
        const { count, error } = await supabase.from(tableName).select('*', { count: 'exact', head: true });
        if (error) throw error;
        updateResult(key, { status: 'success', message: `Таблица ${tableName}: ОК (${count} записей)`, details: `RLS: Доступно для администратора.` });
      } catch (err: any) {
        updateResult(key, { status: 'error', message: `Таблица ${tableName}: Ошибка доступа`, details: `Возможно, проблемы с RLS или таблица не существует: ${err.message}` });
        showError(`Ошибка проверки таблицы ${tableName}: ${err.message}`);
      }
    };

    // Helper to check storage bucket access
    const checkBucket = async (bucketName: string, key: string) => {
      updateResult(key, { status: 'loading', message: `Проверка хранилища ${bucketName}...` });
      try {
        const { data, error } = await supabase.storage.from(bucketName).list('', { limit: 1 });
        if (error) throw error;
        updateResult(key, { status: 'success', message: `Хранилище ${bucketName}: ОК`, details: `Доступно для администратора.` });
      } catch (err: any) {
        updateResult(key, { status: 'error', message: `Хранилище ${bucketName}: Ошибка доступа`, details: `Возможно, проблемы с RLS или бакет не существует: ${err.message}` });
        showError(`Ошибка проверки хранилища ${bucketName}: ${err.message}`);
      }
    };

    await Promise.all([
      checkTable('profiles', 'profilesTable'),
      checkTable('categories', 'categoriesTable'),
      checkTable('reminders', 'remindersTable'),
      checkTable('projects', 'projectsTable'),
      checkTable('conversations', 'conversationsTable'),
      checkTable('messages', 'messagesTable'),
      checkTable('conversation_participants', 'conversationParticipantsTable'),
      checkBucket('avatars', 'avatarsBucket'),
      checkBucket('task-attachments', 'taskAttachmentsBucket'),
      checkBucket('chat-attachments', 'chatAttachmentsBucket'),
    ]);

    setIsChecking(false);
    showSuccess("Проверка системы завершена.");
  };

  useEffect(() => {
    if (!authLoading && user && profile?.is_admin) {
      runSystemCheck();
    } else if (!authLoading && (!user || !profile?.is_admin)) {
      setCheckResults(prev => ({
        ...prev,
        databaseConnection: { status: 'error', message: 'Нет прав администратора.', details: 'Войдите как администратор для выполнения проверки.' },
      }));
    }
  }, [authLoading, user, profile?.is_admin]);

  const getStatusIcon = (status: CheckResult['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error': return <XCircle className="h-5 w-5 text-red-500" />;
      case 'loading': return <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  if (authLoading) {
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!user || !profile?.is_admin) {
    return (
      <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
        <h1 className="text-3xl font-bold mb-6">Инструменты администратора</h1>
        <Card>
          <CardHeader>
            <CardTitle>Доступ запрещен</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">У вас нет прав для доступа к этой странице. Пожалуйста, войдите как администратор.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Инструменты администратора</h1>
        <Button onClick={runSystemCheck} disabled={isChecking}>
          <RefreshCw className={isChecking ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
          {isChecking ? "Выполнение проверки..." : "Запустить проверку системы"}
        </Button>
      </div>

      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Результаты проверки системы</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(checkResults).map(([key, result]) => (
              <div key={key} className="flex items-center gap-3 p-3 border rounded-lg">
                {getStatusIcon(result.status)}
                <div className="flex-1">
                  <p className="font-medium">{result.message}</p>
                  {result.details && <p className="text-sm text-muted-foreground">{result.details}</p>}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <UserManagement />
        <div className="space-y-6">
          <DatabaseStats />
          <StorageMonitor />
          <ActivityLog />
        </div>
      </div>
    </div>
  );
}