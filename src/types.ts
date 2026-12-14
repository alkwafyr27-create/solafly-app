export type CountryOverrideId = 'sa' | 'kw' | 'qa' | 'ae' | 'bh' | 'om';

export type DialectId =
  | 'iq'
  | 'eg'
  | 'sa'
  | 'ae'
  | 'kw'
  | 'qa'
  | 'bh'
  | 'om'
  | 'jo'
  | 'lb'
  | 'sy'
  | 'ps'
  | 'ye'
  | 'ma'
  | 'dz'
  | 'tn'
  | 'ly'
  | 'sd'
  | 'msa';

export type CategoryId =
  | 'engaged'
  | 'married'
  | 'love_check'
  | 'bold'
  | 'who_among_us'
  | 'would_you_rather'
  | 'laugh_play'
  | 'deep_talk'
  | 'fiery_challenges'
  | 'ask_wish';

export type TabId = 'home' | 'play' | 'favorites' | 'settings' | 'online';

export interface OnlinePlayer {
  id: string;
  name: string;
  color: string;
  ready: boolean;
  joinedAt: number;
}

export interface OnlineMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  type: 'text' | 'emoji';
  createdAt: number;
}

export interface OnlineGameState {
  status: 'lobby' | 'playing' | 'finished';
  categoryId: CategoryId | 'random';
  roundSize: number;
  questionIds: string[];
  currentQuestionIndex: number;
  turnOrder: string[];
  currentTurnIndex: number;
  answersCount: Record<string, number>;
  startedAt?: number;
  finishedAt?: number;
}

export interface OnlineRoom {
  code: string;
  hostId: string;
  createdAt: number;
  players: Record<string, OnlinePlayer>;
  gameState: OnlineGameState;
  messages: OnlineMessage[];
}

export interface QuestionItem {
  id: string;
  cat: CategoryId;
  iq: string;
  kh: string;
  khOverrides?: Partial<Record<CountryOverrideId, string>>;
  eg: string;
  msa: string;
}

export interface CategoryMeta {
  id: CategoryId;
  title: string;
  emoji: string;
  subtitle: string;
  accentBg: string;
  accentText: string;
}

export interface UserSettings {
  myName: string;
  partnerName: string;
  dialect: DialectId;
}
