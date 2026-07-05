import { Tile as TileType } from '../types/game';
import './Tile.css';

type TileProps = {
  tile: TileType;
};

export const Tile = ({ tile }: TileProps) => {
  const { value, position, isNew, mergedFrom } = tile;
  const { row, col } = position;

  const tileClass = [
    'tile',
    `tile-${value}`,
    `tile-position-${row}-${col}`,
    isNew && 'tile-new',
    mergedFrom && 'tile-merged',
  ]
    .filter(Boolean)
    .join(' ');

  return <div className={tileClass}>{value}</div>;
};
