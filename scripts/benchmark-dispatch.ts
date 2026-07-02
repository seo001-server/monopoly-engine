/**
 * Dispatch throughput benchmark.
 * Usage: npm run benchmark
 */

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { createGameEngine } from "@/engine/createGameEngine";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { GreedyAI } from "@/simulator/GreedyAI";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";

const TARGET_DISPATCHES = 100_000;
const MAX_STEPS_PER_GAME = 2_000;
const SURRENDER_THRESHOLD = 15_000;

const agent = new GreedyAI();

function main() {
  let engine = createGameEngine({
    seed: 0,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });

  let dispatches = 0;
  let restarts = 0;
  let stepsThisGame = 0;
  const startedAt = performance.now();

  while (dispatches < TARGET_DISPATCHES) {
    const state = engine.getState();

    if (
      state.victory ||
      state.phase === Phase.GAME_OVER ||
      stepsThisGame >= MAX_STEPS_PER_GAME
    ) {
      restarts += 1;
      stepsThisGame = 0;
      engine = createGameEngine({
        seed: restarts,
        logger: new NullLogger(),
        clock: new FixedClock(1000),
      });
      continue;
    }

    const legalCommands = engine.getLegalCommands();

    if (legalCommands.length === 0) {
      restarts += 1;
      stepsThisGame = 0;
      engine = createGameEngine({
        seed: restarts,
        logger: new NullLogger(),
        clock: new FixedClock(1000),
      });
      continue;
    }

    const player = getCurrentPlayer(state);

    if (
      state.phase === Phase.WAIT_ROLL &&
      player.money < SURRENDER_THRESHOLD
    ) {
      const surrender = legalCommands.find(
        (command) => command.type === CommandType.SURRENDER
      );

      if (surrender) {
        engine.dispatch(surrender);
        dispatches += 1;
        stepsThisGame += 1;
        continue;
      }
    }

    engine.dispatch(agent.decide(state, legalCommands));
    dispatches += 1;
    stepsThisGame += 1;

    if (dispatches % 10_000 === 0) {
      console.log(`  ${dispatches.toLocaleString()} dispatches...`);
    }
  }

  const elapsedMs = performance.now() - startedAt;

  console.log(`Benchmark: ${TARGET_DISPATCHES.toLocaleString()} dispatches`);
  console.log(`Total time: ${elapsedMs.toFixed(2)}ms`);
  console.log(
    `Throughput: ${((TARGET_DISPATCHES / elapsedMs) * 1000).toFixed(0)} dispatches/sec`
  );
  console.log(`Game restarts: ${restarts}`);
}

main();
