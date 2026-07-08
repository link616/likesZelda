// 棋盘组件 - SVG 绘制网格 + HTML 棋子
import { useMemo } from 'react';
import type { Board, Move, Piece } from '@shared/types';
import { PIECE_CHAR } from '@shared/engine';

const ROWS = 10;
const COLS = 9;
const CELL = 56;
const PAD = 28;
const WIDTH = PAD * 2 + (COLS - 1) * CELL;
const HEIGHT = PAD * 2 + (ROWS - 1) * CELL;

interface BoardProps {
  board: Board;
  selected: { row: number; col: number } | null;
  legalMoves: Move[];
  lastMove?: Move;
  flipped: boolean;
  onCellClick: (row: number, col: number) => void;
  sideToMove: 'red' | 'black';
  thinkingSide?: 'red' | 'black' | null;
}

function coordToXY(row: number, col: number, flipped: boolean) {
  const r = flipped ? ROWS - 1 - row : row;
  const c = flipped ? COLS - 1 - col : col;
  return { x: PAD + c * CELL, y: PAD + r * CELL };
}

function PieceToken({ piece, x, y, size, isLast, isSelected, thinking }: { piece: Piece; x: number; y: number; size: number; isLast: boolean; isSelected: boolean; thinking?: boolean }) {
  const isRed = piece.side === 'red';
  const char = PIECE_CHAR[piece.type][piece.side];
  return (
    <div className="absolute pointer-events-none select-none" style={{
      left: x - size / 2, top: y - size / 2, width: size, height: size,
      transition: 'all 0.35s cubic-bezier(0.4,0,0.2,1)',
      zIndex: isSelected ? 30 : isLast ? 20 : 10,
    }}>
      <div className={[
        'w-full h-full rounded-full flex items-center justify-center font-brush leading-none transition-all duration-300',
        isRed ? 'bg-gradient-to-b from-vermilion-light to-vermilion-dark text-paper' : 'bg-gradient-to-b from-ink-700 to-ink-950 text-paper',
        'border-2', isRed ? 'border-gold-light/70' : 'border-gold/50',
        isLast ? 'ring-2 ring-gold-light/80 ring-offset-1 ring-offset-ink-950' : '',
        isSelected ? 'ring-4 ring-jade-light ring-offset-2 ring-offset-ink-950 scale-110' : '',
        thinking ? 'animate-pulse' : '',
      ].join(' ')} style={{
        fontSize: size * 0.52,
        boxShadow: isRed ? '0 2px 0 #6e1a13, 0 4px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,200,180,0.3)' : '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(120,120,120,0.3)',
        textShadow: isRed ? '0 1px 2px rgba(0,0,0,0.6), 0 0 4px rgba(232,90,79,0.4)' : '0 1px 2px rgba(0,0,0,0.8), 0 0 4px rgba(201,168,106,0.3)',
      }}>
        <span className="relative -top-px">{char}</span>
      </div>
    </div>
  );
}

export default function ChessBoard({ board, selected, legalMoves, lastMove, flipped, onCellClick, sideToMove, thinkingSide }: BoardProps) {
  const grid = useMemo(() => {
    const lines: React.ReactNode[] = [];
    for (let r = 0; r < ROWS; r++) {
      const y = PAD + r * CELL;
      lines.push(<line key={`h-${r}`} x1={PAD} y1={y} x2={WIDTH - PAD} y2={y} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
    }
    for (let c = 0; c < COLS; c++) {
      const x = PAD + c * CELL;
      if (c === 0 || c === COLS - 1) {
        lines.push(<line key={`v-${c}`} x1={x} y1={PAD} x2={x} y2={HEIGHT - PAD} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
      } else {
        lines.push(<line key={`v-${c}-t`} x1={x} y1={PAD} x2={x} y2={PAD + 4 * CELL} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
        lines.push(<line key={`v-${c}-b`} x1={x} y1={PAD + 5 * CELL} x2={x} y2={HEIGHT - PAD} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
      }
    }
    lines.push(<line key="pal-t-1" x1={PAD + 3 * CELL} y1={PAD} x2={PAD + 5 * CELL} y2={PAD + 2 * CELL} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
    lines.push(<line key="pal-t-2" x1={PAD + 5 * CELL} y1={PAD} x2={PAD + 3 * CELL} y2={PAD + 2 * CELL} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
    lines.push(<line key="pal-b-1" x1={PAD + 3 * CELL} y1={PAD + 7 * CELL} x2={PAD + 5 * CELL} y2={PAD + 9 * CELL} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
    lines.push(<line key="pal-b-2" x1={PAD + 5 * CELL} y1={PAD + 7 * CELL} x2={PAD + 3 * CELL} y2={PAD + 9 * CELL} stroke="#c9a86a" strokeWidth={1.2} strokeOpacity={0.85} />);
    return lines;
  }, []);

  const riverText = (
    <>
      <text x={PAD + 1.8 * CELL} y={PAD + 4.5 * CELL + 8} fill="#c9a86a" opacity={0.65} fontSize={22} fontFamily='"ZCOOL XiaoWei", serif' letterSpacing={8}>楚 河</text>
      <text x={PAD + 5.3 * CELL} y={PAD + 4.5 * CELL + 8} fill="#c9a86a" opacity={0.65} fontSize={22} fontFamily='"ZCOOL XiaoWei", serif' letterSpacing={8}>漢 界</text>
    </>
  );

  const colLabels = useMemo(() => {
    const redLabels = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
    const blackLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const labels: React.ReactNode[] = [];
    for (let c = 0; c < COLS; c++) {
      const x = PAD + c * CELL;
      const blackText = flipped ? redLabels[c] : blackLabels[c];
      const redText = flipped ? blackLabels[c] : redLabels[c];
      labels.push(<text key={`lb-t-${c}`} x={x} y={14} textAnchor="middle" fill="#c9a86a" opacity={0.55} fontSize={12} fontFamily='"Noto Serif SC", serif'>{blackText}</text>);
      labels.push(<text key={`lb-b-${c}`} x={x} y={HEIGHT - 6} textAnchor="middle" fill="#c8362b" opacity={0.65} fontSize={12} fontFamily='"Noto Serif SC", serif'>{redText}</text>);
    }
    return labels;
  }, [flipped]);

  const pieceSize = CELL * 0.86;

  return (
    <div className="relative inline-block" style={{ width: WIDTH, height: HEIGHT }}>
      <div className="absolute inset-0 wood-texture rounded-lg" style={{
        boxShadow: '0 20px 50px rgba(0,0,0,0.6), inset 0 0 60px rgba(60,40,20,0.5), inset 0 1px 0 rgba(201,168,106,0.15)',
      }} />
      <div className="absolute inset-2 rounded-md border border-gold/30 pointer-events-none" />
      <svg width={WIDTH} height={HEIGHT} className="absolute inset-0" style={{ pointerEvents: 'none' }}>
        {grid}
        {riverText}
        {colLabels}
      </svg>
      <div className="absolute inset-0">
        {Array.from({ length: ROWS }).map((_, r) =>
          Array.from({ length: COLS }).map((__, c) => {
            const { x, y } = coordToXY(r, c, flipped);
            const isLegalTarget = legalMoves.some((m) => m.to.row === r && m.to.col === c);
            const isCapture = isLegalTarget && board[r][c];
            return (
              <div key={`cell-${r}-${c}`} className="absolute cursor-pointer" style={{
                left: x - CELL / 2, top: y - CELL / 2, width: CELL, height: CELL,
              }} onClick={() => onCellClick(r, c)}>
                {isLegalTarget && (
                  <div className="absolute rounded-full" style={{
                    left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
                    width: isCapture ? pieceSize * 0.95 : 18, height: isCapture ? pieceSize * 0.95 : 18,
                    border: isCapture ? '2px dashed #5fa889' : '2px solid rgba(95,168,137,0.8)',
                    background: isCapture ? 'rgba(95,168,137,0.18)' : 'rgba(95,168,137,0.35)',
                    boxShadow: '0 0 8px rgba(95,168,137,0.5)',
                  }} />
                )}
              </div>
            );
          }),
        )}
        {board.map((row, r) => row.map((p, c) => {
          if (!p) return null;
          const { x, y } = coordToXY(r, c, flipped);
          const isLast = lastMove && ((lastMove.from.row === r && lastMove.from.col === c) || (lastMove.to.row === r && lastMove.to.col === c));
          const isSelected = selected && selected.row === r && selected.col === c;
          const thinking = thinkingSide === p.side;
          return <PieceToken key={p.id} piece={p} x={x} y={y} size={pieceSize} isLast={!!isLast} isSelected={!!isSelected} thinking={thinking} />;
        }))}
      </div>
      <div className="absolute top-2 left-2 text-[10px] font-body text-gold/60">
        {sideToMove === 'red' ? '红方行棋' : '黑方行棋'}
      </div>
    </div>
  );
}
