import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send } from 'lucide-react';

interface MessageInputProps {
  onSendMessage: (content: string) => void;
  isSending: boolean;
}

export function MessageInput({ onSendMessage, isSending }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Предотвращаем новую строку
      handleSubmit(e); // Вызываем функцию отправки
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-1.5 p-3 border-t bg-background">
      <Textarea
        ref={textareaRef}
        placeholder="Введите сообщение..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown} // Добавлен обработчик onKeyDown
        className="flex-1 min-h-[38px] max-h-[120px] resize-none overflow-y-auto"
        disabled={isSending}
        rows={1}
      />
      <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={isSending || !message.trim()}>
        <Send className="h-4 w-4" />
        <span className="sr-only">Отправить</span>
      </Button>
    </form>
  );
}