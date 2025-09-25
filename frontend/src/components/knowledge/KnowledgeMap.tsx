import { useKnowledgeStore } from '../../stores/useKnowledgeStore';
import { KnowledgeNodeComponent } from './KnowledgeNode';
import { For, createSignal } from 'solid-js';

export const KnowledgeMap: React.FC = () => {
  const { currentSession, currentFocusNodeId, setFocusNode, expandNode } = useKnowledgeStore();
  const session = currentSession();
  const [selectedNode, setSelectedNode] = createSignal<string | null>(null);

  if (!session) {
    return (
      <div class="flex-1 flex items-center justify-center">
        <div class="text-center text-gray-500">
          <p class="text-lg">选择或创建会话开始学习</p>
          <p class="text-sm">知识图谱将在这里可视化显示</p>
        </div>
      </div>
    );
  }

  const handleNodeClick = async (node: any) => {
    setFocusNode(node.id);
    setSelectedNode(node.id);
    if (!node.isExpanded) {
      await expandNode(node.id, session.id);
    }
  };

  // 思维导图布局
  return (
    <div class="flex-1 overflow-auto p-6 bg-gray-50">
      <div class="h-full flex items-center justify-center">
        <div class="relative" style={{ width: '700px', height: '500px' }}>
          {/* 中心节点 - 会话主题 */}
          <div class="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div class="bg-gray-800 text-white px-8 py-6 rounded-2xl shadow-2xl border-2 border-white min-w-56 text-center">
              <div class="font-bold text-xl mb-2">{session.topic}</div>
              <div class="text-sm opacity-90">选择节点开始探索</div>
            </div>
          </div>

          {/* 子节点 - 思维导图式布局 */}
          <For each={session.rootNodes}>
            {(node, index) => {
              const angle = (index() / session.rootNodes.length) * 2 * Math.PI;
              const radius = 180;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              
              return (
                <div
                  class="absolute left-1/2 top-1/2"
                  style={{
                    transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
                  }}
                >
                  {/* 连接线 */}
                  <div
                    class="absolute w-px bg-gray-400 transform origin-top-left z-0"
                    style={{
                      height: `${radius}px`,
                      transform: `rotate(${angle}rad)`,
                      top: '50%',
                      left: '50%'
                    }}
                  />
                  
                  {/* 节点内容 */}
                  <div
                    class={`bg-white px-5 py-4 rounded-xl shadow-lg border-2 cursor-pointer transition-all hover:scale-110 min-w-40 ${
                      selectedNode() === node.id || currentFocusNodeId === node.id
                        ? 'border-blue-500 shadow-xl' 
                        : 'border-gray-300'
                    }`}
                    onClick={() => handleNodeClick(node)}
                  >
                    <div class="font-semibold text-gray-900 text-base text-center mb-1">
                      {node.title}
                    </div>
                    <div class="text-xs text-gray-600 text-center">
                      {node.content || '点击展开详情'}
                    </div>
                    
                    {/* 如果有子节点，显示指示器 */}
                    {node.children && node.children.length > 0 && (
                      <div class="text-xs text-blue-500 text-center mt-2">
                        +{node.children.length} 个子节点
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          </For>

          {/* 如果没有根节点，显示提示 */}
          {session.rootNodes.length === 0 && (
            <div class="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
              <div class="text-gray-400 text-6xl mb-4">🌳</div>
              <p class="text-gray-500">知识树将在对话过程中生成</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};