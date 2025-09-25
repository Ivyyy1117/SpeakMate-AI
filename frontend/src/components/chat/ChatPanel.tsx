import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { SparklesIcon, UserIcon } from '@heroicons/react/24/outline';

export const ChatPanel: React.FC = () => {
  const { messages, currentFocusNode, currentSession } = useKnowledgeStore();
  const focusNode = currentFocusNode();
  const session = currentSession();

  // 如果没有消息，显示欢迎信息
  const displayMessages = messages.length === 0 && session ? [
    {
      id: 'welcome',
      content: `你好！我已为你创建"${session.title}"的学习空间。\n\n你可以：\n• 点击左侧会话节点开始探索\n• 点击中间思维导图展开知识节点\n• 在这里与我对话深入了解每个主题`,
      role: 'assistant' as const,
      timestamp: new Date(),
      nodeId: undefined
    }
  ] : messages;

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* 节点信息头 */}
      <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <SparklesIcon className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-800 truncate">
              {focusNode ? focusNode.title : (session?.title || 'AI学习助手')}
            </h3>
            {focusNode?.description ? (
              <p className="text-sm text-gray-600 truncate">{focusNode.description}</p>
            ) : (
              <p className="text-sm text-gray-500">选择节点开始对话</p>
            )}
          </div>
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {displayMessages.map(message => (
          <div key={message.id} className="flex items-start space-x-3">
            {/* 头像 */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              message.role === 'user' 
                ? 'bg-blue-100 text-blue-600' 
                : 'bg-purple-100 text-purple-600'
            }`}>
              {message.role === 'user' ? (
                <UserIcon className="w-4 h-4" />
              ) : (
                <SparklesIcon className="w-4 h-4" />
              )}
            </div>
            
            {/* 消息内容 */}
            <div className="flex-1 min-w-0">
              <MessageBubble message={message} />
            </div>
          </div>
        ))}
      </div>

      {/* 输入框 */}
      <div className="p-4 border-t bg-white">
        <MessageInput />
      </div>
    </div>
  );
};