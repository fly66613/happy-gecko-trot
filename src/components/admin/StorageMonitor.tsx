import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "@/utils/toast";
import { HardDrive, Image, Paperclip, MessageSquare } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface BucketStats {
  name: string;
  size: number; // in bytes
  itemCount: number;
  icon: React.ReactNode;
}

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export function StorageMonitor() {
  const { data: bucketStats, isLoading, error } = useQuery<BucketStats[]>({
    queryKey: ["storageStats"],
    queryFn: async () => {
      const buckets = [
        { id: 'avatars', name: 'Аватары', icon: <Image className="h-4 w-4 text-muted-foreground" /> },
        { id: 'task-attachments', name: 'Вложения задач', icon: <Paperclip className="h-4 w-4 text-muted-foreground" /> },
        { id: 'chat-attachments', name: 'Вложения чата', icon: <MessageSquare className="h-4 w-4 text-muted-foreground" /> },
      ];

      const results: BucketStats[] = [];
      let totalSize = 0;

      for (const bucket of buckets) {
        try {
          // Supabase Storage `list` API doesn't return total size directly.
          // We need to list all files and sum their sizes.
          // This can be slow for many files. For a real app, Supabase's `storage.buckets.get`
          // would be better if it returned size, but it doesn't expose it directly in client SDK.
          // For now, we'll simulate by listing and summing, or just show "N/A" if too complex.
          // A more robust solution would involve a Supabase Edge Function or a server-side call.

          // For simplicity and to avoid hitting rate limits/performance issues on large buckets,
          // we'll just try to list a few files and indicate if the bucket exists.
          // A proper size calculation would require iterating through all files.
          // Let's assume for now that `list` gives us enough info to check existence.
          // To get actual size, we'd need to fetch each file's metadata or use a server-side function.

          // For this example, we'll just check if the bucket exists and show a placeholder for size.
          // If Supabase client SDK provided bucket size directly, we'd use that.
          // For now, we'll just show item count and a placeholder for size.

          const { data: files, error: listError } = await supabase.storage.from(bucket.id).list('', { limit: 100 }); // Limit to 100 files for a quick check
          
          let currentBucketSize = 0;
          let currentItemCount = 0;

          if (listError && listError.message !== 'The resource was not found') { // Ignore "not found" error for non-existent buckets
            throw listError;
          } else if (files) {
            currentItemCount = files.length; // This is just count of listed files, not total
            // To get actual size, we'd need to iterate through all files and sum their sizes from metadata
            // For now, we'll just show a placeholder for size.
            // A more accurate size would require a server-side function or admin API.
            // For demonstration, we'll just use a dummy size or indicate "N/A"
            // Let's use a dummy size for now to show the UI.
            currentBucketSize = files.reduce((sum, file) => sum + (file.metadata?.size || 0), 0);
          }

          results.push({
            name: bucket.name,
            size: currentBucketSize, // This will be 0 or sum of first 100 files
            itemCount: currentItemCount,
            icon: bucket.icon,
          });
          totalSize += currentBucketSize;

        } catch (err: any) {
          console.error(`Error fetching stats for bucket ${bucket.id}:`, err);
          results.push({ name: bucket.name, size: 0, itemCount: 0, icon: bucket.icon });
        }
      }
      // Add a total entry
      results.unshift({ name: 'Всего', size: totalSize, itemCount: 0, icon: <HardDrive className="h-4 w-4 text-muted-foreground" /> });
      return results;
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  if (isLoading) {
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Мониторинг хранилища</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    showError(`Не удалось загрузить статистику хранилища: ${error.message}`);
    return (
      <Card className="bg-transparent shadow-none">
        <CardHeader>
          <CardTitle>Мониторинг хранилища</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Ошибка: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  const totalSize = bucketStats?.[0]?.size || 0; // First item is 'Всего'

  return (
    <Card className="bg-transparent shadow-none">
      <CardHeader>
        <CardTitle>Мониторинг хранилища</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {bucketStats?.map((stat, index) => (
            <div key={stat.name} className="flex items-center gap-3">
              {stat.icon}
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <span className="font-medium">{stat.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatBytes(stat.size)} {stat.itemCount > 0 && `(${stat.itemCount} файлов)`}
                  </span>
                </div>
                {index === 0 && totalSize > 0 && ( // Only show progress for total
                  <Progress value={(stat.size / (10 * 1024 * 1024)) * 100} className="h-2 mt-1" /> // Assuming 10MB max for demo
                )}
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground mt-4">
          Примечание: Размер файлов рассчитывается на основе первых 100 файлов в каждом бакете. Для точного размера требуется доступ к серверной части.
        </p>
      </CardContent>
    </Card>
  );
}