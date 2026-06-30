import type { NextTurnCommand } from "./NextTurnCommand";
import type { RollDiceCommand } from "./RollDiceCommand";
import type { MovePlayerCommand } from "./MovePlayerCommand";
import type { BuyLandCommand } from "./BuyLandCommand";

export type Command =
  | NextTurnCommand
  | RollDiceCommand
  | MovePlayerCommand
  | BuyLandCommand;