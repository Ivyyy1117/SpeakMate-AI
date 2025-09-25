import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { SessionList } from '../sessions/SessionList';
import { KnowledgeTree } from '../knowledge/KnowledgeTree';
import { ChatPanel } from '../chat/ChatPanel';
import { ResizablePanel } from '../ui/ResizablePanel';

export const ThreePanelLayout: React.FC = () => {
  const { currentSession } = useKnowledgeStore();

  return (
    <div className="flex h-screen bg-white">
      {/* 左侧面板 - 可调整大小 */}
      <ResizablePanel defaultWidth={320} minWidth={280} maxWidth={400}>
        <div className="h-full bg-gray-50 border-r flex flex-col">
          <SessionList />
        </div>
      </ResizablePanel>

      {/* 中间面板 - 可调整大小 */}
      <ResizablePanel defaultWidth={500} minWidth={400} maxWidth={800}>
        <div className="h-full bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
          <div className="p-4 border-b bg-white/80 backdrop-blur-sm">
            <h2 className="text-lg font-semibold">
              {currentSession()?.title || '知识思维导图'}
            </h2>
          </div>
          <KnowledgeTree />
        </div>
      </ResizablePanel>

      {/* 右侧面板 */}
      <div className="flex-1 flex flex-col min-w-96">
        <ChatPanel />
      </div>
    </div>
  );
};