export const LogType = {
  DICE_ROLLED: "DICE_ROLLED",
  PLAYER_MOVED: "PLAYER_MOVED",
  PASS_START_SALARY: "PASS_START_SALARY",
  PROPERTY_LISTED: "PROPERTY_LISTED",
  PROPERTY_BOUGHT: "PROPERTY_BOUGHT",
  PROPERTY_DECLINED: "PROPERTY_DECLINED",
  RENT_DUE: "RENT_DUE",
  RENT_PAID: "RENT_PAID",
  TAX_PAID: "TAX_PAID",
  PLAYER_BANKRUPT: "PLAYER_BANKRUPT",
  GAME_WON: "GAME_WON",
  TURN_ENDED: "TURN_ENDED",
  LAND_IDLE: "LAND_IDLE",
  CARD_DRAWN: "CARD_DRAWN",
  JAIL_ENTERED: "JAIL_ENTERED",
  JAIL_FINE_PAID: "JAIL_FINE_PAID",
  HOUSE_BUILT: "HOUSE_BUILT",
  HOUSE_SOLD: "HOUSE_SOLD",
  HOTEL_BUILT: "HOTEL_BUILT",
  PROPERTY_MORTGAGED: "PROPERTY_MORTGAGED",
  AIRPORT_PROMPT: "AIRPORT_PROMPT",
  AIRPORT_FLY: "AIRPORT_FLY",
  AIRPORT_SKIPPED: "AIRPORT_SKIPPED",
  PROPERTY_SOLD: "PROPERTY_SOLD",
  PLAYER_SURRENDERED: "PLAYER_SURRENDERED",
  ENGINE: "ENGINE",
} as const;

export type LogType =
  (typeof LogType)[keyof typeof LogType];

export interface GameLogEntry {
  readonly version: number;
  readonly timestamp: number;
  readonly type: LogType;
  readonly payload: Record<string, unknown>;
}

export function formatLogEntry(entry: GameLogEntry): string {
  const message = entry.payload.message;

  if (typeof message === "string") {
    return message;
  }

  return entry.type;
}
