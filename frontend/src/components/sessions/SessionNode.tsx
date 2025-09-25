import type { LearningSession } from '../../types';
import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface SessionNodeProps {
  session: LearningSession;
  isCurrent: boolean;
  onSelect: () => void;
}

export const SessionNode: React.FC<SessionNodeProps> = ({ session, isCurrent, onSelect }) => {
  const { toggleSessionExpansion, expandNode, getSessionNodes } = useKnowledgeStore();
  const sessionNodes = getSessionNodes(session.id);

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSessionExpansion(session.id);
  };

  const handleNodeClick = async (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await expandNode(nodeId, session.id);
    onSelect();
  };

  return (
    <div className={`rounded-lg border transition-colors ${
      isCurrent ? 'border-blue-300 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
    }`}>
      {/* 会话标题 */}
      <div
        className="flex items-center p-3 cursor-pointer"
        onClick={onSelect}
      >
        <button
          onClick={handleToggleExpand}
          className="p-1 hover:bg-gray-200 rounded mr-2"
        >
          {session.isExpanded ? (
            <ChevronDownIcon className="w-4 h-4" />
          ) : (
            <ChevronRightIcon className="w-4 h-4" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{session.title}</h3>
          <p className="text-xs text-gray-500">
            {sessionNodes.length} 个节点 • {new Date(session.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* 会话节点列表 */}
      {session.isExpanded && (
        <div className="pl-8 pr-2 pb-2 space-y-1">
          {sessionNodes.map(node => (
            <div
              key={node.id}
              onClick={(e) => handleNodeClick(node.id, e)}
              className="p-2 text-sm rounded hover:bg-white cursor-pointer border border-transparent hover:border-gray-200"
            >
              <div className="font-medium">{node.title}</div>
              {node.description && (
                <div className="text-xs text-gray-600 truncate">{node.description}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};