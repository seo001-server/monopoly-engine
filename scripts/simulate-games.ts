/**
 * Batch game simulation for balance / smoke testing.
 *
 * Usage:
 *   npm run simulate -- --from 0 --to 99 --ai greedy
 *   npm run simulate -- --seeds 0..9 --ai random --csv out.csv
 */

import { writeFileSync } from "node:fs";

import {
  GreedyAI,
  RandomAI,
  simulateGameWithSeed,
} from "@/simulator";
import { SeededRandom } from "@/engine/services/SeededRandom";

import type { AIAgent } from "@/simulator";
import type { SimulateGameResult } from "@/simulator";

type AIKind = "random" | "greedy";

interface CliOptions {
  seeds: number[];
  ai: AIKind;
  csv: string | null;
  maxSteps: number;
  surrenderThreshold: number;
}

function parseArgs(argv: string[]): CliOptions {
  let from = 0;
  let to = 99;
  let seeds: number[] | null = null;
  let ai: AIKind = "greedy";
  let csv: string | null = null;
  let maxSteps = 50_000;
  let surrenderThreshold = 15_000;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;

    if (arg === "--from") {
      from = Number(argv[++i]);
    } else if (arg === "--to") {
      to = Number(argv[++i]);
    } else if (arg === "--seeds") {
      seeds = parseSeedRange(argv[++i]!);
    } else if (arg === "--ai") {
      ai = argv[++i] as AIKind;
    } else if (arg === "--csv") {
      csv = argv[++i] ?? null;
    } else if (arg === "--max-steps") {
      maxSteps = Number(argv[++i]);
    } else if (arg === "--surrender-threshold") {
      surrenderThreshold = Number(argv[++i]);
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
  }

  if (seeds === null) {
    seeds = rangeInclusive(from, to);
  }

  if (ai !== "random" && ai !== "greedy") {
    throw new Error(`Unknown --ai value: ${ai}`);
  }

  return { seeds, ai, csv, maxSteps, surrenderThreshold };
}

function printHelp() {
  console.log(`Monopoly Engine — simulate-games

Options:
  --from <n>                 First seed (default 0)
  --to <n>                   Last seed inclusive (default 99)
  --seeds <start>..<end>     Seed range shorthand, e.g. 0..9999
  --ai random|greedy         AI strategy (default greedy)
  --csv <path>               Write CSV results to file
  --max-steps <n>            Max dispatches per game (default 50000)
  --surrender-threshold <n>  Surrender when cash below (default 15000)
`);
}

function parseSeedRange(input: string): number[] {
  const match = /^(\d+)\.\.(\d+)$/.exec(input);

  if (!match) {
    throw new Error(`Invalid --seeds format: ${input} (expected start..end)`);
  }

  return rangeInclusive(Number(match[1]), Number(match[2]));
}

function rangeInclusive(start: number, end: number): number[] {
  if (end < start) {
    throw new Error(`Invalid seed range: ${start}..${end}`);
  }

  const values: number[] = [];

  for (let seed = start; seed <= end; seed++) {
    values.push(seed);
  }

  return values;
}

function createAgent(kind: AIKind, seed: number): AIAgent {
  if (kind === "greedy") {
    return new GreedyAI();
  }

  return new RandomAI(new SeededRandom(seed + 7_001));
}

function toCsvRow(result: SimulateGameResult): string {
  return [
    result.seed,
    result.winnerId ?? "",
    result.reason ?? "",
    result.rounds,
    result.steps,
    result.durationMs.toFixed(2),
  ].join(",");
}

function summarize(results: SimulateGameResult[]) {
  const finished = results.filter((entry) => entry.winnerId !== null);
  const avgRounds =
    finished.reduce((sum, entry) => sum + entry.rounds, 0) /
    Math.max(finished.length, 1);
  const avgSteps =
    finished.reduce((sum, entry) => sum + entry.steps, 0) /
    Math.max(finished.length, 1);
  const avgDurationMs =
    results.reduce((sum, entry) => sum + entry.durationMs, 0) /
    Math.max(results.length, 1);
  const winnerCounts = new Map<number, number>();

  for (const entry of finished) {
    winnerCounts.set(
      entry.winnerId!,
      (winnerCounts.get(entry.winnerId!) ?? 0) + 1
    );
  }

  return {
    total: results.length,
    finished: finished.length,
    unfinished: results.length - finished.length,
    avgRounds,
    avgSteps,
    avgDurationMs,
    winnerCounts,
  };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const results: SimulateGameResult[] = [];

  console.log(
    `Simulating ${options.seeds.length} games — ai=${options.ai}\n`
  );

  for (const seed of options.seeds) {
    const agent = createAgent(options.ai, seed);
    const result = simulateGameWithSeed(seed, agent, {
      maxSteps: options.maxSteps,
      surrenderThreshold: options.surrenderThreshold,
    });

    results.push(result);

    console.log(
      `seed=${result.seed} winner=${result.winnerId ?? "none"} rounds=${result.rounds} steps=${result.steps} ${result.durationMs.toFixed(1)}ms`
    );
  }

  const stats = summarize(results);

  console.log("\nSummary:");
  console.log(`  games: ${stats.total}`);
  console.log(`  finished: ${stats.finished}`);
  console.log(`  unfinished: ${stats.unfinished}`);
  console.log(`  avg rounds: ${stats.avgRounds.toFixed(1)}`);
  console.log(`  avg steps: ${stats.avgSteps.toFixed(1)}`);
  console.log(`  avg duration: ${stats.avgDurationMs.toFixed(2)}ms`);

  if (stats.winnerCounts.size > 0) {
    console.log("  winners:");

    for (const [playerId, count] of [...stats.winnerCounts.entries()].sort(
      (a, b) => a[0] - b[0]
    )) {
      const pct = ((count / stats.finished) * 100).toFixed(1);
      console.log(`    player ${playerId}: ${count} (${pct}%)`);
    }
  }

  if (options.csv) {
    const header =
      "seed,winnerId,reason,rounds,steps,durationMs";
    const body = results.map(toCsvRow).join("\n");

    writeFileSync(options.csv, `${header}\n${body}\n`, "utf8");
    console.log(`\nCSV written: ${options.csv}`);
  }
}

main();
