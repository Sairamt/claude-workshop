import { Board, Tile, Direction } from '../types/game';

const GRID_SIZE = 4;

let nextTileId = 0;

export const createEmptyBoard = (): Board =>
  Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );

export const createTile = (
  row: number,
  col: number,
  value: number = 2
): Tile => ({
  id: nextTileId++,
  value,
  position: { row, col },
  isNew: true,
});

export const getEmptyPositions = (board: Board): Array<[number, number]> => {
  const empty: Array<[number, number]> = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (board[row][col] === null) {
        empty.push([row, col]);
      }
    }
  }
  return empty;
};

export const addRandomTile = (board: Board): Board => {
  const empty = getEmptyPositions(board);
  if (empty.length === 0) return board;

  const [row, col] = empty[Math.floor(Math.random() * empty.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  const newBoard = board.map((r) => [...r]);
  newBoard[row][col] = createTile(row, col, value);
  return newBoard;
};

export const initializeBoard = (): Board => {
  let board = createEmptyBoard();
  board = addRandomTile(board);
  board = addRandomTile(board);
  return board;
};

const traversals = (direction: Direction): { row: number[]; col: number[] } => {
  const row = Array.from({ length: GRID_SIZE }, (_, i) => i);
  const col = Array.from({ length: GRID_SIZE }, (_, i) => i);

  if (direction === 'right') col.reverse();
  if (direction === 'down') row.reverse();

  return { row, col };
};

export const moveBoard = (
  board: Board,
  direction: Direction
): { board: Board; score: number; moved: boolean } => {
  const newBoard = createEmptyBoard();
  const { row: rowTraversal, col: colTraversal } = traversals(direction);
  let score = 0;
  let moved = false;
  const merged: Set<string> = new Set();

  const getVector = (dir: Direction): { x: number; y: number } => {
    const vectors = {
      up: { x: -1, y: 0 },
      down: { x: 1, y: 0 },
      left: { x: 0, y: -1 },
      right: { x: 0, y: 1 },
    };
    return vectors[dir];
  };

  const findFarthestPosition = (
    row: number,
    col: number,
    vector: { x: number; y: number }
  ): { farthest: { row: number; col: number }; next: { row: number; col: number } } => {
    let previous = { row, col };
    let next = { row: row + vector.x, col: col + vector.y };

    while (
      next.row >= 0 &&
      next.row < GRID_SIZE &&
      next.col >= 0 &&
      next.col < GRID_SIZE &&
      newBoard[next.row][next.col] === null
    ) {
      previous = next;
      next = { row: previous.row + vector.x, col: previous.col + vector.y };
    }

    return { farthest: previous, next };
  };

  const vector = getVector(direction);

  rowTraversal.forEach((row) => {
    colTraversal.forEach((col) => {
      const tile = board[row][col];
      if (tile) {
        const positions = findFarthestPosition(row, col, vector);
        const { next } = positions;
        const nextTile =
          next.row >= 0 &&
          next.row < GRID_SIZE &&
          next.col >= 0 &&
          next.col < GRID_SIZE
            ? newBoard[next.row][next.col]
            : null;

        const posKey = `${next.row},${next.col}`;

        if (
          nextTile &&
          nextTile.value === tile.value &&
          !merged.has(posKey)
        ) {
          const mergedTile: Tile = {
            id: nextTileId++,
            value: tile.value * 2,
            position: { row: next.row, col: next.col },
            mergedFrom: [tile, nextTile],
          };
          newBoard[next.row][next.col] = mergedTile;
          score += mergedTile.value;
          merged.add(posKey);
          moved = true;
        } else {
          const { farthest } = positions;
          newBoard[farthest.row][farthest.col] = {
            ...tile,
            position: { row: farthest.row, col: farthest.col },
          };
          if (farthest.row !== row || farthest.col !== col) {
            moved = true;
          }
        }
      }
    });
  });

  return { board: newBoard, score, moved };
};

export const canMove = (board: Board): boolean => {
  if (getEmptyPositions(board).length > 0) return true;

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const tile = board[row][col];
      if (tile) {
        if (
          (col < GRID_SIZE - 1 &&
            board[row][col + 1]?.value === tile.value) ||
          (row < GRID_SIZE - 1 && board[row + 1][col]?.value === tile.value)
        ) {
          return true;
        }
      }
    }
  }

  return false;
};

export const hasWon = (board: Board): boolean => {
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const tile = board[row][col];
      if (tile && tile.value === 2048) return true;
    }
  }
  return false;
};
