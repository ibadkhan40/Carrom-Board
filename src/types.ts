export interface Player {
  id: string;
  name: string;
  avatar: string;
  side?: number;
  score: number;
}

export interface GameState {
  roomId: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'finished';
  turnIndex: number;
  maxPlayers: number;
  winner?: string;
}

export interface Vec2 {
  x: number;
  y: number;
}

export type CoinType = 'white' | 'black' | 'queen' | 'striker';

export interface CoinData {
  id: string;
  type: CoinType;
  position: Vec2;
  velocity: Vec2;
  isPocketed: boolean;
}
