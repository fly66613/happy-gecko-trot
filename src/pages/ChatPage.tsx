import { useChat } from '@/hooks/useChat';
import { ChatMessages } from '@/components/chat/ChatMessages';
import { MessageInput } from '@/components/chat/MessageInput';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function ChatPage() {
  const { messages, isLoading, error, sendMessage } = useChat();

  return (
    <div className="flex-1 flex flex-col items-center justify-center"> {/* Удалены p-4 pt-6, h-full */}
      <Card className="flex-1 flex flex-col overflow-hidden w-full max-w-lg"> {/* Добавлены w-full max-w-lg */}
        <CardHeader>
          <CardTitle>Общий чат</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
          {error && <div className="text-red-500 p-4">{error}</div>}
          <ChatMessages messages={messages} isLoading={isLoading} />
          <MessageInput onSendMessage={sendMessage} isSending={false} /> {/* isSending пока всегда false, можно добавить состояние */}
        </CardContent>
      </Card>
    </div>
  );
}