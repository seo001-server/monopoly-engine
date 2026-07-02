import type { NextTurnCommand } from "./NextTurnCommand";
import type { RollDiceCommand } from "./RollDiceCommand";
import type { MovePlayerCommand } from "./MovePlayerCommand";
import type { PassStartCommand } from "./PassStartCommand";
import type { LandEventCommand } from "./LandEventCommand";
import type { BuyLandCommand } from "./BuyLandCommand";
import type { DeclineBuyCommand } from "./DeclineBuyCommand";
import type { PayRentCommand } from "./PayRentCommand";
import type { ResolveCardCommand } from "./ResolveCardCommand";
import type { BuildHouseCommand } from "./BuildHouseCommand";
import type { SellHouseCommand } from "./SellHouseCommand";
import type { MortgageCommand } from "./MortgageCommand";
import type { PayJailFineCommand } from "./PayJailFineCommand";
import type { FlyToAirportCommand } from "./FlyToAirportCommand";
import type { SkipAirportFlyCommand } from "./FlyToAirportCommand";
import type { SellPropertyCommand } from "./SellPropertyCommand";
import type { SurrenderCommand } from "./SurrenderCommand";

export type Command =
  | NextTurnCommand
  | RollDiceCommand
  | MovePlayerCommand
  | PassStartCommand
  | LandEventCommand
  | BuyLandCommand
  | DeclineBuyCommand
  | PayRentCommand
  | ResolveCardCommand
  | BuildHouseCommand
  | SellHouseCommand
  | MortgageCommand
  | PayJailFineCommand
  | FlyToAirportCommand
  | SkipAirportFlyCommand
  | SellPropertyCommand
  | SurrenderCommand;
