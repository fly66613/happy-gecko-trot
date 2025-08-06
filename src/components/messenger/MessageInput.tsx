import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Check, X } from 'lucide-react'; // Добавлены Check и X
import { Message } from '@/types'; // Импорт типа Message

interface MessageInputProps {
  onSendMessage: (content: string) => void;
  onUpdateMessage: (messageId: string, content: string) => void; // Новое свойство для обновления
  isSending: boolean;
  editingMessage: Message | null; // Новое свойство для редактируемого сообщения
  onCancelEdit: () => void; // Новое свойство для отмены редактирования
}

export function MessageInput({ onSendMessage, onUpdateMessage, isSending, editingMessage, onCancelEdit }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Заполнение поля ввода при начале редактирования
  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.content);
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
    if (message.trim()) {
      if (editingMessage) {
        onUpdateMessage(editingMessage.id, message.trim());
        onCancelEdit(); // Выходим из режима редактирования после сохранения
      } else {
        onSendMessage(message.trim());
      }
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-1.5 p-3 border-t bg-background">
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
      <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={isSending || !message.trim()}>
        {editingMessage ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
        <span className="sr-only">{editingMessage ? "Сохранить" : "Отправить"}</span>
      </Button>
    </form>
  );
}