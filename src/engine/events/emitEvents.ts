import { LogType } from "@/engine/domain/GameLog";

import type { GameLogEntry } from "@/engine/domain/GameLog";
import type { Clock } from "@/engine/services/Clock";

import { EventType } from "./GameEvent";
import type { GameEvent } from "./GameEvent";

const LOG_TO_EVENT: Partial<Record<LogType, EventType>> = {
  [LogType.DICE_ROLLED]: EventType.DICE_ROLLED,
  [LogType.PLAYER_MOVED]: EventType.PLAYER_MOVED,
  [LogType.PASS_START_SALARY]: EventType.MONEY_CHANGED,
  [LogType.PROPERTY_BOUGHT]: EventType.PROPERTY_BOUGHT,
  [LogType.RENT_PAID]: EventType.MONEY_CHANGED,
  [LogType.TAX_PAID]: EventType.MONEY_CHANGED,
  [LogType.TURN_ENDED]: EventType.TURN_ENDED,
  [LogType.GAME_WON]: EventType.GAME_WON,
  [LogType.CARD_DRAWN]: EventType.CARD_DRAWN,
  [LogType.JAIL_ENTERED]: EventType.JAIL_ENTERED,
  [LogType.PLAYER_BANKRUPT]: EventType.PLAYER_BANKRUPT,
  [LogType.JAIL_FINE_PAID]: EventType.MONEY_CHANGED,
};

export function mapLogEntryToEvent(entry: GameLogEntry): GameEvent | null {
  const eventType = LOG_TO_EVENT[entry.type];

  if (!eventType) {
    return null;
  }

  return {
    type: eventType,
    version: entry.version,
    timestamp: entry.timestamp,
    payload: entry.payload,
  };
}

export function emitEventsFromLogs(
  previousLogCount: number,
  logs: readonly GameLogEntry[],
  _clock: Clock
): GameEvent[] {
  const newEntries = logs.slice(previousLogCount);
  const events: GameEvent[] = [];

  for (const entry of newEntries) {
    const event = mapLogEntryToEvent(entry);

    if (event) {
      events.push(event);
    }
  }

  return events;
}
