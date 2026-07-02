export const EventType = {
  DICE_ROLLED: "DICE_ROLLED",
  PLAYER_MOVED: "PLAYER_MOVED",
  MONEY_CHANGED: "MONEY_CHANGED",
  PROPERTY_BOUGHT: "PROPERTY_BOUGHT",
  TURN_ENDED: "TURN_ENDED",
  GAME_WON: "GAME_WON",
  CARD_DRAWN: "CARD_DRAWN",
  JAIL_ENTERED: "JAIL_ENTERED",
  PLAYER_BANKRUPT: "PLAYER_BANKRUPT",
} as const;

export type EventType = (typeof EventType)[keyof typeof EventType];

export interface GameEvent {
  readonly type: EventType;
  readonly version: number;
  readonly timestamp: number;
  readonly payload: Record<string, unknown>;
}
