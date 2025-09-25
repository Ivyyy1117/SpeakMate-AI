import type { KnowledgeNode } from '../../types';
import { ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface KnowledgeNodeProps {
  node: KnowledgeNode;
  index: number;
  isFocused: boolean;
  onNodeClick: (node: KnowledgeNode) => void;
}

export const KnowledgeNodeComponent: React.FC<KnowledgeNodeProps> = ({ 
  node, 
  index, 
  isFocused, 
  onNodeClick 
}) => {
  const colors = [
    'bg-blue-100 border-blue-300',
    'bg-green-100 border-green-300', 
    'bg-purple-100 border-purple-300',
    'bg-orange-100 border-orange-300',
  ];
  
  const colorClass = colors[index % colors.length];

  return (
    <div className={`rounded-xl border-2 p-4 transition-all cursor-pointer hover:scale-105 ${
      isFocused ? 'ring-4 ring-blue-200 ring-opacity-50 shadow-lg' : 'shadow-md'
    } ${colorClass}`}>
      <div 
        className="flex items-center justify-between mb-2"
        onClick={() => onNodeClick(node)}
      >
        <h3 className="font-bold text-lg">{node.title}</h3>
        {node.children && node.children.length > 0 && (
          <button className="p-1 rounded-full bg-white/50">
            {node.isExpanded ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
      
      {node.description && (
        <p className="text-sm text-gray-700 mb-3">{node.description}</p>
      )}
      
      {node.isLoading && (
        <div className="flex items-center text-sm text-gray-600">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-600 mr-2"></div>
          生成内容中...
        </div>
      )}

      {/* 子节点 */}
      {node.isExpanded && node.children && (
        <div className="mt-3 space-y-2 pl-4 border-l-2 border-white/50">
          {node.children.map(child => (
            <div
              key={child.id}
              className="p-2 bg-white/50 rounded-lg text-sm hover:bg-white/70"
              onClick={(e) => {
                e.stopPropagation();
                onNodeClick(child);
              }}
            >
              {child.title}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};