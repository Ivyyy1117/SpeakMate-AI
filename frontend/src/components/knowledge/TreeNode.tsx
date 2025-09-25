import type { KnowledgeNode } from '../../types';
import { ChevronRightIcon, ChevronDownIcon, DocumentTextIcon, AcademicCapIcon } from '@heroicons/react/24/outline';

interface TreeNodeProps {
  node: KnowledgeNode;
  depth: number;
  index: number;
  totalSiblings: number;
  isFocused: boolean;
  onNodeClick: (node: KnowledgeNode) => void;
}

export const TreeNode: React.FC<TreeNodeProps> = ({ 
  node, 
  depth, 
  index,
  totalSiblings,
  isFocused, 
  onNodeClick 
}) => {
  const hasChildren = node.children && node.children.length > 0;
  const indent = depth * 24;

  const getNodeIcon = () => {
    if (depth === 0) return <AcademicCapIcon className="w-4 h-4 text-blue-500" />;
    return <DocumentTextIcon className="w-4 h-4 text-gray-500" />;
  };

  return (
    <div className="relative">
      {/* 连接线 */}
      {depth > 0 && (
        <div 
          className="absolute left-0 top-4 w-4 h-px bg-gray-300"
          style={{ left: `${indent - 12}px` }}
        />
      )}

      {/* 节点内容 */}
      <div 
        className={`flex items-start mb-1 cursor-pointer group relative ${
          isFocused ? 'z-10' : ''
        }`}
        style={{ marginLeft: `${indent}px` }}
        onClick={() => onNodeClick(node)}
      >
        {/* 展开/收起按钮 */}
        {hasChildren && (
          <button className="p-1 mr-1 mt-0.5 text-gray-400 hover:text-gray-600 rounded">
            {node.isExpanded ? (
              <ChevronDownIcon className="w-3 h-3" />
            ) : (
              <ChevronRightIcon className="w-3 h-3" />
            )}
          </button>
        )}
        
        {/* 图标 */}
        <div className="mr-2 mt-0.5">
          {getNodeIcon()}
        </div>

        {/* 节点内容 */}
        <div className={`flex-1 min-w-0 p-2 rounded-lg border transition-all ${
          isFocused 
            ? 'bg-blue-50 border-blue-300 shadow-md' 
            : 'bg-white border-gray-200 hover:border-gray-300'
        }`}>
          <div className="font-medium text-sm">{node.title}</div>
          {node.description && (
            <div className="text-xs text-gray-600 mt-1">{node.description}</div>
          )}
          {node.isLoading && (
            <div className="flex items-center text-xs text-gray-500 mt-1">
              <div className="animate-spin rounded-full h-2 w-2 border-b-2 border-gray-500 mr-1"></div>
              生成中...
            </div>
          )}
        </div>
      </div>

      {/* 子节点 */}
      {node.isExpanded && hasChildren && (
        <div className="relative">
          {/* 垂直线 */}
          {node.children!.length > 0 && (
            <div 
              className="absolute left-0 top-0 bottom-0 w-px bg-gray-300"
              style={{ left: `${indent + 8}px` }}
            />
          )}
          
          {node.children!.map((child, childIndex) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              index={childIndex}
              totalSiblings={node.children!.length}
              isFocused={child.id === isFocused}
              onNodeClick={onNodeClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};