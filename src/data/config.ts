export const gameConfig = {
  /** 默认 44 格口字形世界地图 */
  boardSize: 44,
  /** 最少 4 人开局 */
  minPlayers: 4,
  startingMoney: 20000,
  passStartSalary: 4000,
  jailFine: 50,
  jailPosition: 22,
  maxJailTurns: 3,
  /** 机场直飞固定费用 */
  airportFlyFee: 100,
  houseCost: 50,
  hotelCost: 50,
  mortgageRate: 0.5,
  bank: {
    cash: 0,
    housesRemaining: 100,
    hotelsRemaining: 30,
  },
} as const;
