import { useState } from "react";
import { useAttachments } from "@/hooks/useAttachments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, Trash2, ExternalLink } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AttachmentsPage() {
  const { attachments, isLoading, deleteAttachment, isDeleting } = useAttachments();
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<string | null>(null);

  const handleDeleteClick = (fileName: string) => {
    setFileToDelete(fileName);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (fileToDelete) {
      deleteAttachment(fileToDelete, {
        onSettled: () => {
          setDeleteDialogOpen(false);
          setFileToDelete(null);
        },
      });
    }
  };

  return (
    <div className="flex-1 space-y-8 p-4 sm:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Мои вложения</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-6 w-6 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-1/2 mb-2" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : attachments.length === 0 ? (
          <div className="col-span-full text-center py-10">
            <p className="text-muted-foreground">У вас пока нет вложений.</p>
          </div>
        ) : (
          attachments.map((file) => (
            <Card key={file.name}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium flex items-center gap-2 truncate">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span className="truncate">{file.name}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={file.publicUrl} target="_blank" rel="noopener noreferrer" download={file.name}>
                    <Download className="mr-2 h-4 w-4" />
                    Скачать
                  </a>
                </Button>
                <Button variant="destructive" size="sm" onClick={() => handleDeleteClick(file.name)} disabled={isDeleting}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Удалить
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Подтвердите удаление</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить файл "{fileToDelete}"? Это действие необратимо.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="ghost">Отмена</Button>
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? "Удаление..." : "Удалить"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}