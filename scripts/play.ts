/**
 * Monopoly Engine CLI — runs a full game to completion.
 * Usage: npm run play
 */

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { createGameEngine } from "@/engine/createGameEngine";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { isInJail } from "@/engine/rules/jail";
import { NullLogger } from "@/engine/services/LoggerImpl";

const SEED = 42;
const MAX_ROUNDS = 2000;
const VERBOSE = process.argv.includes("--verbose");
/** 资金低于此门槛时 AI 主动投降，加速游戏收尾 */
const SURRENDER_THRESHOLD = 15000;

const engine = createGameEngine({
  seed: SEED,
  logger: new NullLogger(),
});

function log(msg: string) {
  if (VERBOSE) {
    console.log(msg);
  }
}

/**
 * Resolve all non-roll phases after a dice roll / move.
 * Returns true if the game ended during resolution.
 */
function resolvePhases(): boolean {
  let guard = 0;

  while (guard++ < 50) {
    const state = engine.getState();

    if (state.victory || state.phase === Phase.GAME_OVER) {
      return true;
    }

    const player = getCurrentPlayer(state);

    switch (state.phase) {
      case Phase.BUY_DECISION: {
        const tile = state.board.tiles[player.position];
        const price = tile.property?.price ?? 0;

        if (player.money >= price) {
          engine.dispatch({
            type: CommandType.BUY_LAND,
            playerId: player.id,
            tileId: player.position,
          });
        } else {
          engine.dispatch({
            type: CommandType.DECLINE_BUY,
            playerId: player.id,
            tileId: player.position,
          });
        }
        break;
      }

      case Phase.PAY_RENT: {
        engine.dispatch({
          type: CommandType.PAY_RENT,
          playerId: player.id,
          tileId: player.position,
        });
        break;
      }

      case Phase.CARD_DRAW: {
        engine.dispatch({
          type: CommandType.RESOLVE_CARD,
          playerId: player.id,
          tileId: player.position,
        });
        break;
      }

      case Phase.AIRPORT_SELECT: {
        const airports = state.board.tiles
          .filter((t) => t.type === "Airport" && t.id !== player.position)
          .map((t) => t.id);

        if (airports.length > 0) {
          engine.dispatch({
            type: CommandType.FLY_TO_AIRPORT,
            playerId: player.id,
            fromTileId: player.position,
            toTileId: airports[0],
          });
        } else {
          engine.dispatch({
            type: CommandType.SKIP_AIRPORT_FLY,
            playerId: player.id,
            tileId: player.position,
          });
        }
        break;
      }

      case Phase.END_TURN:
        return false;

      case Phase.WAIT_ROLL:
        return false;

      default:
        return false;
    }
  }

  return false;
}

console.log(`Monopoly Engine CLI — seed ${SEED}\n`);

const initState = engine.getState();
console.log(
  `Board size: ${initState.board.size} tiles, Players: ${initState.players.length}\n`
);

let roundsPlayed = 0;

while (roundsPlayed < MAX_ROUNDS) {
  const state = engine.getState();

  if (state.victory || state.phase === Phase.GAME_OVER) {
    break;
  }

  const player = getCurrentPlayer(state);

  if (player.status !== PlayerStatus.Active) {
    engine.dispatch({ type: CommandType.NEXT_TURN });
    continue;
  }

  if (
    state.phase === Phase.WAIT_ROLL &&
    player.isAI &&
    player.money < SURRENDER_THRESHOLD
  ) {
    log(`${player.name} surrenders (money: $${player.money})`);
    engine.dispatch({
      type: CommandType.SURRENDER,
      playerId: player.id,
    });
    continue;
  }

  const inJail = isInJail(state, player.id);

  if (inJail) {
    const jailPlayer = state.players.find((p) => p.id === player.id)!;

    if (jailPlayer.jailTurns === 1 && jailPlayer.money >= 50) {
      engine.dispatch({
        type: CommandType.PAY_JAIL_FINE,
        playerId: player.id,
      });
      continue;
    }
  }

  engine.dispatch({ type: CommandType.ROLL_DICE });
  roundsPlayed++;

  const afterRoll = engine.getState();

  if (VERBOSE) {
    const cp = getCurrentPlayer(afterRoll);
    const tile = afterRoll.board.tiles[cp.position];
    log(
      `[Round ${afterRoll.turn.round}] ${cp.name} rolled ${afterRoll.dice?.total}, ` +
        `landed on ${tile.name} (#${cp.position}) — phase: ${afterRoll.phase}`
    );
  }

  if (resolvePhases()) {
    break;
  }

  const afterResolve = engine.getState();

  if (
    afterResolve.phase === Phase.END_TURN ||
    afterResolve.phase === Phase.WAIT_ROLL
  ) {
    if (afterResolve.phase === Phase.END_TURN) {
      engine.dispatch({ type: CommandType.NEXT_TURN });
    }
  }
}

const finalState = engine.getState();

console.log(
  `\nGame finished after ${roundsPlayed} dice rolls (${finalState.turn.round} rounds)`
);

if (finalState.victory) {
  const winner = finalState.players.find(
    (p) => p.id === finalState.victory!.winnerId
  );
  console.log(
    `\nWinner: ${winner?.name ?? `Player ${finalState.victory.winnerId}`} (${finalState.victory.reason})`
  );
} else {
  console.log("\nGame ended without a winner (max rounds reached)");
}

console.log("\nFinal standings:");
finalState.players
  .slice()
  .sort((a, b) => {
    if (a.status === PlayerStatus.Winner) return -1;
    if (b.status === PlayerStatus.Winner) return 1;
    if (a.status === PlayerStatus.Bankrupt && b.status !== PlayerStatus.Bankrupt) return 1;
    if (b.status === PlayerStatus.Bankrupt && a.status !== PlayerStatus.Bankrupt) return -1;
    return b.money - a.money;
  })
  .forEach((player, rank) => {
    const ownedCount = player.ownedTileIds.length;
    console.log(
      `  ${rank + 1}. ${player.name} — $${player.money} | ${ownedCount} properties | status: ${player.status}`
    );
  });

console.log(
  "\nState serializable:",
  JSON.stringify(finalState).length > 0 ? "✓" : "✗"
);
