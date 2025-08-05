import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea'; // Импорт Textarea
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

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-1.5 p-3 border-t bg-background"> {/* Изменено items-center на items-end для лучшего выравнивания */}
      <Textarea
        ref={textareaRef}
        placeholder="Введите сообщение..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="flex-1 min-h-[38px] max-h-[120px] resize-none overflow-y-auto" // Добавлены мин/макс высота и отключено ручное изменение размера
        disabled={isSending}
        rows={1} // Начинаем с одной строки
      />
      <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={isSending}> {/* Скорректирован размер и добавлен shrink-0 */}
        <Send className="h-4 w-4" />
        <span className="sr-only">Отправить</span>
      </Button>
    </form>
  );
}