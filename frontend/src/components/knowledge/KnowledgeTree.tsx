import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { TreeNode } from './TreeNode';

export const KnowledgeTree: React.FC = () => {
  const { currentSession, currentFocusNodeId, setFocusNode, expandNode } = useKnowledgeStore();
  const session = currentSession();

  if (!session) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <div className="text-6xl mb-4">🌳</div>
          <p className="text-lg">选择或创建会话开始学习</p>
          <p className="text-sm">思维导图将在这里显示</p>
        </div>
      </div>
    );
  }

  const handleNodeClick = async (node: any) => {
    setFocusNode(node.id);
    if (!node.isExpanded) {
      await expandNode(node.id, session.id);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-4xl mx-auto">
        {/* 树状图容器 */}
        <div className="relative">
          {session.rootNodes.map((rootNode, index) => (
            <TreeNode
              key={rootNode.id}
              node={rootNode}
              depth={0}
              index={index}
              totalSiblings={session.rootNodes.length}
              isFocused={rootNode.id === currentFocusNodeId}
              onNodeClick={handleNodeClick}
            />
          ))}
        </div>
        
        {session.rootNodes.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🌱</div>
            <p className="text-gray-500">点击左侧节点生成知识树</p>
          </div>
        )}
      </div>
    </div>
  );
};