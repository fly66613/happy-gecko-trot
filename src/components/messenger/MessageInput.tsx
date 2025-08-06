import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Check, X, Paperclip } from 'lucide-react'; // Добавлен Paperclip
import { Message } from '@/types'; // Импорт типа Message

interface MessageInputProps {
  onSendMessage: (content: string, file: File | null) => void; // Изменено: добавлен file
  onUpdateMessage: (messageId: string, content: string) => void;
  isSending: boolean;
  editingMessage: Message | null;
  onCancelEdit: () => void;
}

export function MessageInput({ onSendMessage, onUpdateMessage, isSending, editingMessage, onCancelEdit }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null); // Новое состояние для файла
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null); // Референс для скрытого input file

  // Заполнение поля ввода при начале редактирования
  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.content);
      setSelectedFile(null); // При редактировании файла нет
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    } else {
      setMessage('');
    }
  }, [editingMessage]);

  // Автоматическое изменение размера textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() || selectedFile) { // Отправляем, если есть текст или файл
      if (editingMessage) {
        onUpdateMessage(editingMessage.id, message.trim());
        onCancelEdit();
      } else {
        onSendMessage(message.trim(), selectedFile); // Передаем файл
      }
      setMessage('');
      setSelectedFile(null); // Очищаем выбранный файл после отправки
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Сброс значения input file
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    } else {
      setSelectedFile(null);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1.5 p-3 border-t bg-background">
      {selectedFile && (
        <div className="flex items-center justify-between text-sm p-2 bg-muted rounded-md">
          <div className="flex items-center gap-2 truncate">
            <Paperclip className="h-4 w-4 shrink-0" />
            <span className="truncate">{selectedFile.name}</span>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleClearFile}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div className="flex items-end gap-1.5">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden" // Скрываем стандартный input
          disabled={isSending || !!editingMessage} // Отключаем выбор файла при редактировании
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSending || !!editingMessage} // Отключаем кнопку при редактировании
        >
          <Paperclip className="h-4 w-4" />
          <span className="sr-only">Прикрепить файл</span>
        </Button>
        <Textarea
          ref={textareaRef}
          placeholder={editingMessage ? "Редактировать сообщение..." : "Введите сообщение..."}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 min-h-[38px] max-h-[120px] resize-none overflow-y-auto"
          disabled={isSending}
          rows={1}
        />
        {editingMessage && (
          <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={onCancelEdit} disabled={isSending}>
            <X className="h-4 w-4" />
            <span className="sr-only">Отмена редактирования</span>
          </Button>
        )}
        <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={isSending || (!message.trim() && !selectedFile)}>
          {editingMessage ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          <span className="sr-only">{editingMessage ? "Сохранить" : "Отправить"}</span>
        </Button>
      </div>
    </form>
  );
}