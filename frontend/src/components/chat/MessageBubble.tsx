import type { Message } from '../../types';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div>
      {/* 消息元信息 */}
      <div className={`text-xs mb-1 ${isUser ? 'text-blue-600' : 'text-purple-600'}`}>
        {isUser ? '你' : 'AI助手'} • {new Date(message.timestamp).toLocaleTimeString()}
      </div>
      
      {/* 消息内容 */}
      <div className={`rounded-lg px-4 py-3 max-w-full ${
        isUser
          ? 'bg-blue-500 text-white'
          : 'bg-white text-gray-800 border shadow-sm'
      }`}>
        <div className="whitespace-pre-wrap leading-relaxed">
          {message.content}
        </div>
      </div>
    </div>
  );
};