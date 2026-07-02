export const Phase = {
  WAIT_ROLL: "WAIT_ROLL",
  MOVING: "MOVING",
  LAND_EVENT: "LAND_EVENT",
  BUY_DECISION: "BUY_DECISION",
  PAY_RENT: "PAY_RENT",
  CARD_DRAW: "CARD_DRAW",
  AUCTION: "AUCTION",
  END_TURN: "END_TURN",
  AIRPORT_SELECT: "AIRPORT_SELECT",
  GAME_OVER: "GAME_OVER",
} as const;

export type Phase = (typeof Phase)[keyof typeof Phase];

export const LandEventKind = {
  Buy: "Buy",
  Rent: "Rent",
  Card: "Card",
  Tax: "Tax",
  GoToJail: "GoToJail",
  Airport: "Airport",
  None: "None",
} as const;

export type LandEventKind =
  (typeof LandEventKind)[keyof typeof LandEventKind];
