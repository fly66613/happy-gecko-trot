import { useChat } from '@/hooks/useChat';
import { ChatMessages } from '@/components/chat/ChatMessages';
import { MessageInput } from '@/components/chat/MessageInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect } from 'react'; // Импорт useEffect
import { useUnreadMessages } from '@/components/UnreadMessagesProvider'; // Импорт useUnreadMessages

export default function ChatPage() {
  const { messages, isLoading, error, sendMessage } = useChat();
  const { resetUnread } = useUnreadMessages(); // Получаем функцию сброса

  // Сбрасываем счетчик непрочитанных сообщений при монтировании страницы чата
  useEffect(() => {
    resetUnread();
  }, [resetUnread]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center">
      <Card className="flex-1 flex flex-col overflow-hidden w-full max-w-lg">
        <CardHeader>
          <CardTitle>Общий чат</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
          {error && <div className="text-red-500 p-4">{error}</div>}
          <ChatMessages messages={messages} isLoading={isLoading} />
          <MessageInput onSendMessage={sendMessage} isSending={false} />
        </CardContent>
      </Card>
    </div>
  );
}