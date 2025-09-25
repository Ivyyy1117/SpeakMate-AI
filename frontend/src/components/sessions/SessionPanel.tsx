import { For } from 'solid-js';
import { knowledgeStore } from '../../stores/useKnowledgeStore';

export function SessionPanel() {
  const session = knowledgeStore.currentSession();

  return (
    <div class="h-full flex flex-col bg-white">
      <div class="p-4 border-b border-gray-200">
        <h2 class="text-lg font-semibold text-gray-900">学习会话</h2>
      </div>
      
      <div class="flex-1 overflow-auto p-4">
        {session ? (
          <div class="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div class="flex justify-between items-start mb-3">
              <h3 class="font-semibold text-gray-900 text-base">{session.topic}</h3>
              <span class="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                {session.rootNodes?.length || 0} 个节点
              </span>
            </div>
            <p class="text-sm text-gray-600 mb-4">创建于 {session.createdAt.toLocaleDateString('zh-CN')}</p>
            
            <div class="space-y-3">
              <For each={session.rootNodes?.slice(0, 5)}>
                {(node) => (
                  <div class="text-sm p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
                    <div class="font-medium text-gray-800 truncate">{node.title}</div>
                    <div class="text-xs text-gray-500 mt-1 truncate">
                      {node.content || '暂无描述'}
                    </div>
                  </div>
                )}
              </For>
              
              {(!session.rootNodes || session.rootNodes.length === 0) && (
                <div class="text-center text-gray-500 py-4">
                  <div class="text-2xl mb-2">💡</div>
                  <p class="text-sm">开始对话生成知识节点</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div class="text-center text-gray-500 py-8">
            <div class="text-4xl mb-2">🎓</div>
            <p>请先创建学习会话</p>
          </div>
        )}
      </div>
    </div>
  );
}