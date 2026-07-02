export const TileType = {
  Start: "Start",
  Land: "Land",
  Chance: "Chance",
  Community: "Community",
  Tax: "Tax",
  Jail: "Jail",
  GoToJail: "GoToJail",
  FreeParking: "FreeParking",
  Station: "Station",
  Utility: "Utility",
  StockExchange: "StockExchange",
  Shop: "Shop",
  BlackMarket: "BlackMarket",
  Airport: "Airport",
} as const;

export type TileType =
  (typeof TileType)[keyof typeof TileType];
