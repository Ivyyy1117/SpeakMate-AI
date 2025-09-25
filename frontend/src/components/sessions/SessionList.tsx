import { useState } from 'react';
import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { SessionNode } from './SessionNode';
import { 
  MagnifyingGlassIcon, 
  PlusIcon, 
  TrashIcon,
  ClockIcon 
} from '@heroicons/react/24/outline';

export const SessionList: React.FC = () => {
  const { sessions, currentSessionId, setCurrentSession, createNewSession, isLoading } = useKnowledgeStore();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleNewSession = async () => {
    const topic = prompt('请输入你想学习的主题：');
    if (topic && topic.trim()) {
      await createNewSession(topic.trim());
    }
  };

  const clearAllSessions = () => {
    if (confirm('确定要清空所有会话吗？')) {
      useKnowledgeStore.setState({ sessions: [] });
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* 顶部标题和搜索 */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-semibold text-gray-800">学习会话</h1>
          <button
            onClick={clearAllSessions}
            className="p-1 text-gray-400 hover:text-red-500 rounded"
            title="清空所有会话"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
        
        {/* 搜索框 */}
        <div className="relative">
          <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索会话..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* 会话统计 */}
      <div className="px-4 py-2 bg-gray-100 border-b text-xs text-gray-600 flex justify-between">
        <span>{sessions.length} 个会话</span>
        <span className="flex items-center">
          <ClockIcon className="w-3 h-3 mr-1" />
          {new Date().toLocaleDateString()}
        </span>
      </div>

      {/* 会话列表 */}
      <div className="flex-1 overflow-y-auto">
        {filteredSessions.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              {searchTerm ? (
                <>
                  <div className="text-gray-400 text-4xl mb-2">🔍</div>
                  <p className="text-gray-500">没有找到匹配的会话</p>
                </>
              ) : (
                <>
                  <div className="text-gray-400 text-4xl mb-2">🎓</div>
                  <p className="text-gray-500 mb-4">还没有学习会话</p>
                  <button
                    onClick={handleNewSession}
                    disabled={isLoading}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 text-sm"
                  >
                    {isLoading ? '创建中...' : '创建新会话'}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {filteredSessions.map(session => (
              <SessionNode
                key={session.id}
                session={session}
                isCurrent={session.id === currentSessionId}
                onSelect={() => setCurrentSession(session.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 新建会话按钮 */}
      <div className="p-4 border-t">
        <button
          onClick={handleNewSession}
          disabled={isLoading}
          className="w-full flex items-center justify-center px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 font-medium"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          {isLoading ? '创建中...' : '新建会话'}
        </button>
      </div>
    </div>
  );
};