import { create } from 'zustand';
import type { KnowledgeNode, LearningSession, Message, AppState } from '../types';

interface KnowledgeState extends AppState {
  // 计算属性
  currentSession: () => LearningSession | undefined;
  currentFocusNode: () => KnowledgeNode | undefined;
  getSessionNodes: (sessionId: string) => KnowledgeNode[];
  
  // 动作
  createNewSession: (topic: string) => Promise<string>;
  generateInitialTree: (sessionId: string, topic: string) => Promise<KnowledgeNode[]>;
  expandNode: (nodeId: string, sessionId: string) => Promise<void>;
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>, updateContent?: boolean) => void;
  toggleSessionExpansion: (sessionId: string) => void;
  setCurrentSession: (sessionId: string) => void;
  setFocusNode: (nodeId: string | null) => void;
  sendChatMessage: (content: string, nodeId?: string) => Promise<void>;
}

export const useKnowledgeStore = create<KnowledgeState>((set, get) => ({
  // 初始状态
  sessions: [],
  currentSessionId: null,
  currentFocusNodeId: null,
  messages: [],
  isLoading: false,

  // 计算属性
  currentSession: () => {
    const state = get();
    return state.sessions.find(s => s.id === state.currentSessionId);
  },

  currentFocusNode: () => {
    const state = get();
    if (!state.currentFocusNodeId) return undefined;
    
    const currentSession = state.currentSession();
    if (!currentSession) return undefined;
    
    return findNodeById(currentSession.rootNodes, state.currentFocusNodeId);
  },

  getSessionNodes: (sessionId: string) => {
    const session = get().sessions.find(s => s.id === sessionId);
    return session ? flattenNodes(session.rootNodes) : [];
  },

  // 创建新会话
  createNewSession: async (topic: string) => {
    set({ isLoading: true, messages: [] });

    const newSession: LearningSession = {
      id: Date.now().toString(),
      title: topic,
      rootNodes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      isExpanded: true,
    };

    set(state => ({
      sessions: [newSession, ...state.sessions],
      currentSessionId: newSession.id,
    }));

    // 生成初始知识树
    const rootNodes = await get().generateInitialTree(newSession.id, topic);
    
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === newSession.id
          ? { ...session, rootNodes, updatedAt: new Date() }
          : session
      ),
      isLoading: false,
    }));

    // 添加欢迎消息
    get().addMessage({
      content: `我已为你创建"${topic}"的学习空间。点击左侧节点开始探索！`,
      role: 'assistant',
    });

    return newSession.id;
  },

  // 生成初始知识树
  generateInitialTree: async (sessionId: string, topic: string): Promise<KnowledgeNode[]> => {
    // 模拟AI生成根节点
    return [
      {
        id: `${sessionId}-root-1`,
        title: `${topic}的基础概念`,
        description: '核心定义和基本原理',
        level: 0,
        isExpanded: false,
        sessionId,
        children: [
          {
            id: `${sessionId}-1-1`,
            title: '基本定义',
            level: 1,
            isExpanded: false,
            sessionId,
          },
          {
            id: `${sessionId}-1-2`, 
            title: '历史发展',
            level: 1,
            isExpanded: false,
            sessionId,
          },
        ],
      },
      {
        id: `${sessionId}-root-2`,
        title: `${topic}的技术架构`,
        description: '系统组成和实现方式',
        level: 0,
        isExpanded: false,
        sessionId,
        children: [
          {
            id: `${sessionId}-2-1`,
            title: '核心组件',
            level: 1, 
            isExpanded: false,
            sessionId,
          },
        ],
      },
    ];
  },

  // 展开节点（生成子节点和内容）
  expandNode: async (nodeId: string, sessionId: string) => {
    const state = get();
    const node = findNodeById(state.sessions.find(s => s.id === sessionId)?.rootNodes || [], nodeId);
    if (!node) return;

    // 标记节点为加载中
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? {
              ...session,
              rootNodes: updateNodeProperty(session.rootNodes, nodeId, 'isLoading', true),
            }
          : session
      ),
    }));

    // 模拟AI生成子节点和内容
    setTimeout(() => {
      const newChildren: KnowledgeNode[] = [
        {
          id: `${nodeId}-child-1`,
          title: `${node.title}的深入解析`,
          level: node.level + 1,
          isExpanded: false,
          sessionId,
        },
        {
          id: `${nodeId}-child-2`,
          title: `${node.title}的实际应用`,
          level: node.level + 1, 
          isExpanded: false,
          sessionId,
        },
      ];

      const nodeContent = `## ${node.title}的详细解释

这是关于${node.title}的详细学习内容，包括：
- 核心概念解析
- 关键技术要点  
- 实际应用场景
- 常见问题解答`;

      set(state => ({
        sessions: state.sessions.map(session =>
          session.id === sessionId
            ? {
                ...session,
                rootNodes: updateNodeWithChildrenAndContent(
                  session.rootNodes, 
                  nodeId, 
                  newChildren,
                  nodeContent
                ),
              }
            : session
        ),
        currentFocusNodeId: nodeId,
      }));

      // 添加节点解释消息
      get().addMessage({
        content: `正在展开节点: ${node.title}\n\n${nodeContent}`,
        role: 'assistant',
        nodeId,
      }, true);

    }, 1500);
  },

  // 添加消息
  addMessage: (message, updateContent = false) => {
    const newMessage: Message = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date(),
    };

    set(state => ({ 
      messages: [...state.messages, newMessage] 
    }));

    // 如果需要更新节点内容
    if (updateContent && message.nodeId) {
      const state = get();
      const session = state.currentSession();
      if (session) {
        set(state => ({
          sessions: state.sessions.map(s =>
            s.id === session.id
              ? {
                  ...s,
                  rootNodes: updateNodeProperty(s.rootNodes, message.nodeId!, 'content', message.content),
                }
              : s
          ),
        }));
      }
    }
  },

  // 发送聊天消息
  sendChatMessage: async (content: string, nodeId?: string) => {
    const state = get();
    const sessionId = state.currentSessionId;
    if (!sessionId) return;

    // 添加用户消息
    get().addMessage({ content, role: 'user', nodeId });

    // 模拟AI回复
    setTimeout(() => {
      get().addMessage({ 
        content: `这是对"${content}"的回复。在实际版本中，这里会调用AI接口生成智能回复。`,
        role: 'assistant',
        nodeId,
      });
    }, 1000);
  },

  // 切换会话展开状态
  toggleSessionExpansion: (sessionId: string) => {
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? { ...session, isExpanded: !session.isExpanded }
          : session
      ),
    }));
  },

  // 设置当前会话
  setCurrentSession: (sessionId: string) => {
    set({ 
      currentSessionId: sessionId,
      currentFocusNodeId: null,
      messages: [],
    });
  },

  // 设置聚焦节点
  setFocusNode: (nodeId: string | null) => {
    set({ currentFocusNodeId: nodeId });
  },
}));

// 辅助函数
function findNodeById(nodes: KnowledgeNode[], nodeId: string): KnowledgeNode | undefined {
  for (const node of nodes) {
    if (node.id === nodeId) return node;
    if (node.children) {
      const found = findNodeById(node.children, nodeId);
      if (found) return found;
    }
  }
  return undefined;
}

function updateNodeProperty(
  nodes: KnowledgeNode[], 
  nodeId: string, 
  property: keyof KnowledgeNode, 
  value: any
): KnowledgeNode[] {
  return nodes.map(node =>
    node.id === nodeId
      ? { ...node, [property]: value }
      : node.children
      ? { ...node, children: updateNodeProperty(node.children, nodeId, property, value) }
      : node
  );
}

function updateNodeWithChildrenAndContent(
  nodes: KnowledgeNode[],
  nodeId: string,
  children: KnowledgeNode[],
  content: string
): KnowledgeNode[] {
  return nodes.map(node =>
    node.id === nodeId
      ? { 
          ...node, 
          children: [...(node.children || []), ...children],
          content,
          isLoading: false,
          isExpanded: true,
        }
      : node.children
      ? { ...node, children: updateNodeWithChildrenAndContent(node.children, nodeId, children, content) }
      : node
  );
}

function flattenNodes(nodes: KnowledgeNode[]): KnowledgeNode[] {
  return nodes.reduce<KnowledgeNode[]>((acc, node) => {
    acc.push(node);
    if (node.children) {
      acc.push(...flattenNodes(node.children));
    }
    return acc;
  }, []);
}