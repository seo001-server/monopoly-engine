import { useMemo } from "react";

import { Phase } from "@/engine/domain/Phase";
import { CommandType } from "@/engine/commands";

import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";
import type { Tile } from "@/engine/domain/Tile";

import { canPayJailFine } from "@/engine/rules/jail";
import {
  canBuildHouse,
  canBuildHotel,
  canMortgage,
  canSellHouse,
  canUnmortgage,
} from "@/engine/rules/property";

import { DicePanel } from "@/features/dice/DicePanel";
import { RollButton } from "@/features/dice/RollButton";
import { MoneyPanel } from "@/features/economy/MoneyPanel";
import { TransactionLog } from "@/features/economy/TransactionLog";
import { LandCard } from "@/features/land/LandCard";
import { PropertyActions } from "@/features/land/PropertyActions";
import { InventoryPanel } from "@/features/inventory/InventoryPanel";

import { HudDrawer } from "./HudDrawer";

import type { UseDiceRollResult } from "@/hooks/useDiceRoll";

import "./GameHud.css";

export type HudPanelId =
  | "dice"
  | "tile"
  | "property"
  | "status"
  | "inventory"
  | "log";

const HUD_BUTTONS: readonly {
  id: HudPanelId;
  label: string;
  icon: string;
}[] = [
  { id: "dice", label: "骰子", icon: "🎲" },
  { id: "tile", label: "格子", icon: "📍" },
  { id: "property", label: "地产", icon: "🏠" },
  { id: "status", label: "状况", icon: "💰" },
  { id: "inventory", label: "背包", icon: "🎒" },
  { id: "log", label: "日志", icon: "📜" },
] as const;

const PANEL_TITLES: Record<HudPanelId, string> = {
  dice: "骰子",
  tile: "当前格子",
  property: "地产管理",
  status: "对局状况",
  inventory: "背包",
  log: "事件日志",
};

export interface GameHudProps {
  gameState: GameState;
  engine: GameEngineExtended;
  currentPlayer: Player;
  currentTile: Tile;
  owner: Player | null;
  openPanel: HudPanelId | null;
  onTogglePanel: (panel: HudPanelId) => void;
  onClosePanel: () => void;
  diceRoll: UseDiceRollResult;
  isBlocked: boolean;
}

function hasPropertyActions(
  gameState: GameState,
  player: Player
): boolean {
  const canManage =
    gameState.phase === Phase.END_TURN ||
    gameState.phase === Phase.WAIT_ROLL;

  if (
    !canManage ||
    player.id !== gameState.turn.currentPlayerId
  ) {
    return false;
  }

  return player.ownedTileIds.some((tileId) => {
    return (
      canBuildHouse(gameState, player.id, tileId) ||
      canBuildHotel(gameState, player.id, tileId) ||
      canSellHouse(gameState, player.id, tileId) ||
      canMortgage(gameState, player.id, tileId) ||
      canUnmortgage(gameState, player.id, tileId)
    );
  });
}

export function GameHud({
  gameState,
  engine,
  currentPlayer,
  currentTile,
  owner,
  openPanel,
  onTogglePanel,
  onClosePanel,
  diceRoll,
  isBlocked,
}: GameHudProps) {
  const gameOver = gameState.victory !== null;

  const badges = useMemo(() => {
    const canRoll =
      gameState.phase === Phase.WAIT_ROLL && !gameOver;
    const itemCount = currentPlayer.inventory.length;
    const propertyReady = hasPropertyActions(
      gameState,
      currentPlayer
    );

    return {
      dice: canRoll,
      inventory: itemCount > 0 ? itemCount : false,
      property: propertyReady,
    } as Partial<
      Record<HudPanelId, number | boolean>
    >;
  }, [gameState, currentPlayer, gameOver]);

  function dispatch(
    command: Parameters<GameEngineExtended["dispatch"]>[0]
  ) {
    engine.dispatch(command);
  }

  function renderPanelContent() {
    if (!openPanel) {
      return null;
    }

    switch (openPanel) {
      case "dice":
        return (
          <>
            <DicePanel
              dice={gameState.dice}
              faces={
                diceRoll.phase !== "idle"
                  ? diceRoll.faces
                  : undefined
              }
              rolling={diceRoll.phase === "rolling"}
              landed={diceRoll.phase === "landed"}
            />
            <div className="game-hud__dice-actions">
              <RollButton
                phase={gameState.phase}
                gameOver={gameOver}
                disabled={!diceRoll.canRoll || diceRoll.isAnimating}
                onRoll={diceRoll.startRoll}
              />
              {gameState.phase === Phase.WAIT_ROLL &&
                canPayJailFine(gameState) && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: CommandType.PAY_JAIL_FINE,
                        playerId: currentPlayer.id,
                      })
                    }
                  >
                    交赎金
                  </button>
                )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  dispatch({ type: CommandType.NEXT_TURN })
                }
                disabled={
                  gameState.phase !== Phase.END_TURN ||
                  gameOver
                }
              >
                下一回合
              </button>
            </div>
          </>
        );
      case "tile":
        return (
          <LandCard tile={currentTile} owner={owner} />
        );
      case "property":
        return (
          <PropertyActions
            gameState={gameState}
            engine={engine}
            player={currentPlayer}
            embedded
          />
        );
      case "status":
        return (
          <MoneyPanel
            gameState={gameState}
            currentPlayer={currentPlayer}
          />
        );
      case "inventory":
        return <InventoryPanel player={currentPlayer} />;
      case "log":
        return (
          <TransactionLog logs={gameState.logs} />
        );
      default:
        return null;
    }
  }

  function handleHudButtonClick(id: HudPanelId) {
    if (isBlocked) {
      return;
    }

    if (id === "dice") {
      if (diceRoll.canRoll && !diceRoll.isAnimating) {
        diceRoll.startRoll();
        return;
      }
    }

    onTogglePanel(id);
  }

  return (
    <>
      <nav className="game-hud" aria-label="游戏菜单">
        {HUD_BUTTONS.map(({ id, label, icon }) => {
          const badge = badges[id];
          const isActive = openPanel === id;
          const isHighlighted =
            id === "dice" &&
            gameState.phase === Phase.WAIT_ROLL &&
            !gameOver &&
            currentPlayer.id ===
              gameState.turn.currentPlayerId &&
            !currentPlayer.isAI &&
            !diceRoll.isAnimating &&
            !isBlocked;

          return (
            <button
              key={id}
              type="button"
              className={`game-hud__btn${isActive ? " game-hud__btn--active" : ""}${isHighlighted ? " game-hud__btn--pulse" : ""}${isBlocked ? " game-hud__btn--disabled" : ""}`}
              title={
                id === "dice" &&
                diceRoll.canRoll &&
                !diceRoll.isAnimating &&
                !isBlocked
                  ? "点击掷骰"
                  : label
              }
              aria-label={label}
              aria-pressed={isActive}
              disabled={isBlocked}
              onClick={() => handleHudButtonClick(id)}
            >
              <span className="game-hud__icon">{icon}</span>
              <span className="game-hud__label">{label}</span>
              {badge !== undefined && badge !== false && (
                <span className="game-hud__badge">
                  {typeof badge === "number" ? badge : ""}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {openPanel && (
        <HudDrawer
          title={PANEL_TITLES[openPanel]}
          open
          onClose={onClosePanel}
        >
          {renderPanelContent()}
        </HudDrawer>
      )}
    </>
  );
}
