import { CommandType } from "@/engine/commands";

import type { HandlerRegistry } from "@/engine/bus";

import { BuildHouseHandler } from "./BuildHouseHandler";
import { BuyLandHandler } from "./BuyLandHandler";
import { DeclineBuyHandler } from "./DeclineBuyHandler";
import { LandEventHandler } from "./LandEventHandler";
import { MortgageHandler } from "./MortgageHandler";
import { MovePlayerHandler } from "./MovePlayerHandler";
import { NextTurnHandler } from "./NextTurnHandler";
import { PassStartHandler } from "./PassStartHandler";
import { PayJailFineHandler } from "./PayJailFineHandler";
import { FlyToAirportHandler } from "./FlyToAirportHandler";
import { SkipAirportFlyHandler } from "./SkipAirportFlyHandler";
import { PayRentHandler } from "./PayRentHandler";
import { ResolveCardHandler } from "./ResolveCardHandler";
import { RollDiceHandler } from "./RollDiceHandler";
import { SellHouseHandler } from "./SellHouseHandler";
import { SellPropertyHandler } from "./SellPropertyHandler";
import { SurrenderHandler } from "./SurrenderHandler";

export function registerHandlers(
  registry: HandlerRegistry
): void {
  registry.register(
    CommandType.ROLL_DICE,
    new RollDiceHandler()
  );
  registry.register(
    CommandType.MOVE_PLAYER,
    new MovePlayerHandler()
  );
  registry.register(
    CommandType.PASS_START,
    new PassStartHandler()
  );
  registry.register(
    CommandType.LAND_EVENT,
    new LandEventHandler()
  );
  registry.register(
    CommandType.BUY_LAND,
    new BuyLandHandler()
  );
  registry.register(
    CommandType.DECLINE_BUY,
    new DeclineBuyHandler()
  );
  registry.register(
    CommandType.PAY_RENT,
    new PayRentHandler()
  );
  registry.register(
    CommandType.RESOLVE_CARD,
    new ResolveCardHandler()
  );
  registry.register(
    CommandType.NEXT_TURN,
    new NextTurnHandler()
  );
  registry.register(
    CommandType.BUILD_HOUSE,
    new BuildHouseHandler()
  );
  registry.register(
    CommandType.SELL_HOUSE,
    new SellHouseHandler()
  );
  registry.register(
    CommandType.MORTGAGE,
    new MortgageHandler()
  );
  registry.register(
    CommandType.PAY_JAIL_FINE,
    new PayJailFineHandler()
  );
  registry.register(
    CommandType.FLY_TO_AIRPORT,
    new FlyToAirportHandler()
  );
  registry.register(
    CommandType.SKIP_AIRPORT_FLY,
    new SkipAirportFlyHandler()
  );
  registry.register(
    CommandType.SELL_PROPERTY,
    new SellPropertyHandler()
  );
  registry.register(
    CommandType.SURRENDER,
    new SurrenderHandler()
  );
}
