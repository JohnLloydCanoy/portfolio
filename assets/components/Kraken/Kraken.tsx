import "./Kraken.css";

export interface KrakenProps {
  /** Rendered width and height in pixels. */
  size?: number;
  /** Additional CSS class names for the root SVG element. */
  className?: string;
  /** Accessible label describing the illustration. */
  ariaLabel?: string;
  /** Enable subtle stepped pixel water bob animation. */
  animated?: boolean;
}

const PALETTE: Record<string, string> = {
  O: "#2b0610", // deep maroon-black outline
  D: "#5a0f1f", // dark maroon shadow
  B: "#8f1d2c", // kraken maroon/red body
  L: "#c43c47", // bright crimson highlight
  S: "#e88d8b", // suction cup accent
  F: "#a8dadc", // water foam crest
  U: "#1d5d7a", // mid ocean water
  N: "#0f3247", // deep ocean water
};

/** 24x24 pixel art map of maroon Kraken tentacles rising from water. */
const KRAKEN_GRID = [
  "........................",
  "........................",
  "........OOO.............",
  ".......OLBOO............",
  "......OBLDBO...OO.......",
  "......OBDO....OBLO......",
  "......OBSO...OBLDO......",
  ".OO....OBDO..OBSO.......",
  "OLBO...OBSO..OBDO...OO..",
  "OBLDO...OBDO.OBDO..OBLO.",
  ".OBSO...OBDO.OBSO.OBLDO.",
  "..OBDO..OBLO.OBDO.OBSO..",
  "..OBSO.OBBDO.OBDOOBBDO..",
  "...OBDOOBLDO.OBLOOBDO...",
  "...OBDOOBSO..OBSOOBDO...",
  "...OBLOOBDO..OBDOOBLO...",
  "..OBBDOOBDO.OBBDOOBDO...",
  ".FFOBDOFFOBDFOBDOFFOBDF.",
  "FFUOBDDUUOBDUOBDDUUOBDFF",
  "UUUUUUUUUUUUUUUUUUUUUUUU",
  "UUFFUUUUUFFUUUUUFFUUUUUU",
  "UNNNUUUNNNNNUUUNNNNUUUNN",
  "NNNNNNNNNNNNNNNNNNNNNNNN",
  "NNNNNNNNNNNNNNNNNNNNNNNN",
] as const;

const GRID_WIDTH = KRAKEN_GRID[0].length;
const GRID_HEIGHT = KRAKEN_GRID.length;
const TENTACLE_CHARS = new Set(["O", "D", "B", "L", "S"]);

export function Kraken({
  size = 192,
  className = "",
  ariaLabel = "Pixelated maroon Kraken tentacles rising from water",
  animated = true,
}: KrakenProps) {
  const classes = ["kraken", animated ? "kraken--animated" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={classes}
      width={size}
      height={size}
      viewBox={`0 0 ${GRID_WIDTH} ${GRID_HEIGHT}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={ariaLabel}
      xmlns="http://www.w3.org/2000/svg"
    >
      {KRAKEN_GRID.map((row, y) =>
        row.split("").map((cell, x) => {
          const fill = PALETTE[cell];
          if (!fill) return null;
          const isTentacle = TENTACLE_CHARS.has(cell);
          return (
            <rect
              key={`${x}-${y}`}
              className={isTentacle ? "kraken__tentacle" : undefined}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={fill}
            />
          );
        }),
      )}
    </svg>
  );
}

export default Kraken;
