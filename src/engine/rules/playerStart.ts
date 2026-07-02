/** 所有玩家从起点（tile 0）出发，沿环顺时针前进 */
export function getPlayerStartPosition(
  _playerIndex: number,
  _boardSize: number,
  _playerCount: number
): number {
  return 0;
}

export function assignPlayerStartPositions<
  T extends { readonly id: number; readonly position: number },
>(
  players: readonly T[],
  boardSize: number
): T[] {
  return players.map((player, index) => ({
    ...player,
    position: getPlayerStartPosition(
      index,
      boardSize,
      players.length
    ),
  }));
}
