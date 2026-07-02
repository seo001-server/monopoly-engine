import { describe, expect, it } from "vitest";

import { LandEventKind, Phase } from "@/engine/domain/Phase";
import { CommandType } from "@/engine/commands";
import { TileType } from "@/constants/TileType";

import { gameConfig } from "@/data/config";
import { createGameState } from "@/engine/createGameState";
import { FlyToAirportHandler } from "@/engine/handlers/FlyToAirportHandler";
import { LandEventHandler } from "@/engine/handlers/LandEventHandler";
import { ConsoleLogger } from "@/engine/services/LoggerImpl";
import { SystemClock } from "@/engine/services/SystemClock";
import {
  getPlayerStartPosition,
} from "@/engine/rules/playerStart";
import {
  getFlyTargets,
} from "@/engine/rules/airport";
import { classifyLandEvent } from "@/engine/rules/land";

const context = {
  random: { next: () => 0, nextInt: () => 0 },
  logger: new ConsoleLogger(),
  clock: new SystemClock(),
};

function stateWithPlayerOnTile(
  tileId: number,
  playerId = 1
) {
  const state = createGameState({ seed: 1 });

  return {
    ...state,
    phase: Phase.LAND_EVENT,
    players: state.players.map((player) =>
      player.id === playerId
        ? { ...player, position: tileId }
        : player
    ),
  };
}

describe("player start positions", () => {
  it("starts every player at tile 0", () => {
    expect(getPlayerStartPosition(0, 44, 2)).toBe(0);
    expect(getPlayerStartPosition(1, 44, 2)).toBe(0);
    expect(getPlayerStartPosition(0, 44, 4)).toBe(0);
    expect(getPlayerStartPosition(3, 44, 4)).toBe(0);
  });

  it("assigns all players to start in createGameState", () => {
    const state = createGameState({ seed: 1 });

    expect(state.players.map((player) => player.position)).toEqual(
      [0, 0, 0, 0]
    );
  });
});

describe("airport fly", () => {
  it("classifies airport tiles", () => {
    const state = createGameState({ seed: 1 });
    const airport = state.board.tiles.find(
      (tile) => tile.type === TileType.Airport
    )!;

    expect(
      classifyLandEvent(state, 1, airport.id)
    ).toBe(LandEventKind.Airport);
    const airportCount = state.board.tiles.filter(
      (tile) => tile.type === TileType.Airport
    ).length;
    expect(getFlyTargets(state, airport.id).length).toBe(
      airportCount - 1
    );
  });

  it("enters AIRPORT_SELECT when landing on airport", () => {
    const state = createGameState({ seed: 1 });
    const airport = state.board.tiles.find(
      (tile) => tile.type === TileType.Airport
    )!;

    const handler = new LandEventHandler();
    const next = handler.execute(
      stateWithPlayerOnTile(airport.id),
      {
        type: CommandType.LAND_EVENT,
        playerId: 1,
        tileId: airport.id,
      },
      context,
      () => {}
    );

    expect(next.phase).toBe(Phase.AIRPORT_SELECT);
  });

  it("flies to chosen airport", () => {
    const state = createGameState({ seed: 1 });
    const airport = state.board.tiles.find(
      (tile) => tile.type === TileType.Airport
    )!;
    const target = getFlyTargets(state, airport.id)[0]!;

    const handler = new FlyToAirportHandler();
    const next = handler.execute(
      {
        ...stateWithPlayerOnTile(airport.id),
        phase: Phase.AIRPORT_SELECT,
      },
      {
        type: CommandType.FLY_TO_AIRPORT,
        playerId: 1,
        fromTileId: airport.id,
        toTileId: target.id,
      },
      context
    );

    expect(
      next.players.find((player) => player.id === 1)?.position
    ).toBe(target.id);
    expect(
      next.players.find((player) => player.id === 1)?.money
    ).toBe(gameConfig.startingMoney - gameConfig.airportFlyFee);
    expect(next.bank.cash).toBe(gameConfig.airportFlyFee);
    expect(next.phase).toBe(Phase.END_TURN);
  });

  it("rejects flight when player cannot afford fee", () => {
    const state = createGameState({ seed: 1 });
    const airport = state.board.tiles.find(
      (tile) => tile.type === TileType.Airport
    )!;
    const target = getFlyTargets(state, airport.id)[0]!;

    const handler = new FlyToAirportHandler();
    const brokeState = {
      ...stateWithPlayerOnTile(airport.id),
      phase: Phase.AIRPORT_SELECT,
      players: stateWithPlayerOnTile(airport.id).players.map(
        (player) =>
          player.id === 1
            ? { ...player, money: gameConfig.airportFlyFee - 1 }
            : player
      ),
    };

    expect(() =>
      handler.execute(
        brokeState,
        {
          type: CommandType.FLY_TO_AIRPORT,
          playerId: 1,
          fromTileId: airport.id,
          toTileId: target.id,
        },
        context
      )
    ).toThrow();
  });
});
