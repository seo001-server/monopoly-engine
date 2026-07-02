import { formatLogEntry } from "@/engine/domain/GameLog";

import type { GameLogEntry } from "@/engine/domain/GameLog";

import "./TransactionLog.css";

export interface TransactionLogProps {
  logs: readonly GameLogEntry[];
  maxItems?: number;
}

export function TransactionLog({
  logs,
  maxItems = 12,
}: TransactionLogProps) {
  const visible = logs.slice(-maxItems).reverse();

  return (
    <section className="transaction-log">
      <h2 className="transaction-log__title">
        事件日志
      </h2>
      {visible.length === 0 ? (
        <p className="transaction-log__empty">
          暂无记录
        </p>
      ) : (
        <ul className="transaction-log__list">
          {visible.map((log, index) => (
            <li
              key={`${log.version}-${index}`}
              className="transaction-log__item"
            >
              <span className="transaction-log__type">
                {log.type}
              </span>
              <span className="transaction-log__message">
                {formatLogEntry(log)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
