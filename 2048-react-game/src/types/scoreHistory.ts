export type ScoreHistoryEntry = {
  id: string;
  score: number;
  date: string;
  tiles: number;
  won: boolean;
};

export type ScoreHistory = ScoreHistoryEntry[];
