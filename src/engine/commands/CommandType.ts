export const CommandType = {
  NEXT_TURN: "NEXT_TURN",
  ROLL_DICE: "ROLL_DICE",
  MOVE_PLAYER: "MOVE_PLAYER",
  BUY_LAND: "BUY_LAND",
} as const;

export type CommandType =
  (typeof CommandType)[keyof typeof CommandType];