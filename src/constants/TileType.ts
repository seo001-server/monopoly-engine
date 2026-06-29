export const TileType = {
    Start: "START",
    Land: "LAND",
    Chance: "CHANCE",
    Tax: "TAX",
    Jail: "JAIL",
  } as const;
  
  export type TileType =
    (typeof TileType)[keyof typeof TileType];