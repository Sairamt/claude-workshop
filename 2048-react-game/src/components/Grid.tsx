import { Board as BoardType } from '../types/game';
import { Tile } from './Tile';
import './Grid.css';

type GridProps = {
  board: BoardType;
};

export const Grid = ({ board }: GridProps) => {
  const cells = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      cells.push(<div key={`cell-${row}-${col}`} className="grid-cell" />);
    }
  }

  const tiles = board.flat().filter((tile) => tile !== null);

  return (
    <div className="grid-container">
      <div className="grid">{cells}</div>
      <div className="tile-container">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} />
        ))}
      </div>
    </div>
  );
};
