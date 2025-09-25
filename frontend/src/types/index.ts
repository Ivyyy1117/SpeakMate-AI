// 知识节点类型
export interface KnowledgeNode {
  id: string;
  title: string;
  description?: string;
  content?: string;
  children?: KnowledgeNode[];
  parentId?: string;
  level: number;
  isExpanded: boolean;
  isLoading?: boolean;
  sessionId: string;
}

// 学习会话类型
export interface LearningSession {
  id: string;
  title: string;
  rootNodes: KnowledgeNode[];
  createdAt: Date;
  updatedAt: Date;
  isExpanded: boolean;
}

// 消息类型
export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  nodeId?: string;
}

// 应用状态
export interface AppState {
  sessions: LearningSession[];
  currentSessionId: string | null;
  currentFocusNodeId: string | null;
  messages: Message[];
  isLoading: boolean;
}