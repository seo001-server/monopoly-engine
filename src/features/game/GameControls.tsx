import { useState } from "react";

import { CommandType } from "@/engine/commands";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { SerializedGame } from "@/engine/SerializedGame";

import {
  clearSave,
  downloadJson,
  hasSave,
  loadFromLocalStorage,
  saveToLocalStorage,
} from "./persistence";

import "./GameControls.css";

const SAVE_SLOT = 1;

export interface GameControlsProps {
  engine: GameEngineExtended;
  onLoad: (saved: SerializedGame) => void;
  onReset: () => void;
}

export function GameControls({
  engine,
  onLoad,
  onReset,
}: GameControlsProps) {
  const [message, setMessage] = useState<string | null>(null);

  function showMessage(text: string) {
    setMessage(text);
    window.setTimeout(() => setMessage(null), 2500);
  }

  function handleSave() {
    const saved = engine.serialize();

    saveToLocalStorage(SAVE_SLOT, saved);
    showMessage("存档已保存");
  }

  function handleLoad() {
    const saved = loadFromLocalStorage<SerializedGame>(SAVE_SLOT);

    if (!saved?.state) {
      showMessage("没有找到存档");
      return;
    }

    onLoad(saved);
    showMessage("读档成功");
  }

  function handleExportReplay() {
    const replay = engine.exportReplay();

    downloadJson(
      `monopoly-replay-${replay.initialState.seed}.json`,
      replay
    );
    showMessage("Replay 已导出");
  }

  function handleClearSave() {
    clearSave(SAVE_SLOT);
    showMessage("存档已清除");
  }

  function handleSurrender() {
    const playerId = engine.getState().turn.currentPlayerId;

    engine.dispatch({
      type: CommandType.SURRENDER,
      playerId,
    });
  }

  return (
    <div className="game-controls">
      <div className="game-controls__buttons">
        <button type="button" onClick={handleSave}>
          存档
        </button>
        <button
          type="button"
          onClick={handleLoad}
          disabled={!hasSave(SAVE_SLOT)}
        >
          读档
        </button>
        <button type="button" onClick={handleExportReplay}>
          导出 Replay
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleClearSave}
          disabled={!hasSave(SAVE_SLOT)}
        >
          清除存档
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onReset}
        >
          新游戏
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={handleSurrender}
        >
          投降
        </button>
      </div>
      {message && (
        <p className="game-controls__message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
