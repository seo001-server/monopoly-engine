import { useEffect, useState } from "react";

import { Phase } from "@/engine/domain/Phase";

import { useGameSession } from "@/hooks/useGameSession";
import { useAIAutoPlay } from "@/hooks/useAIAutoPlay";
import { useDiceRoll } from "@/hooks/useDiceRoll";
import { usePlayerMovementAnimation } from "@/hooks/usePlayerMovementAnimation";

import { getCurrentPlayer } from "@/engine/rules/helpers";
import { getTile } from "@/engine/rules/land";

import { Board } from "@/features/board/Board";
import { AIThinking } from "@/features/ai/AIThinking";
import { DiceRollOverlay } from "@/features/dice/DiceRollOverlay";
import { GameControls } from "@/features/game/GameControls";
import { InteractionBlocker } from "@/features/game/InteractionBlocker";
import { GamePhaseOverlay } from "@/features/game/GamePhaseOverlay";
import { VictoryBanner } from "@/features/game/VictoryBanner";
import { GameHud } from "@/features/hud/GameHud";
import type { HudPanelId } from "@/features/hud/GameHud";

import type { CharacterByPlayerId } from "@/engine/rules/character";

import "./GamePage.css";

export interface GamePageProps {
  seed?: number;
  characterByPlayerId: CharacterByPlayerId;
}

export function GamePage({
  seed = 42,
  characterByPlayerId,
}: GamePageProps) {
  const baseConfig = { seed, characterByPlayerId };
  const { engine, gameState, resetSession, loadSession } =
    useGameSession(baseConfig);
  const diceRoll = useDiceRoll(engine, gameState);
  const isDiceActive = diceRoll.phase !== "idle";
  const movement = usePlayerMovementAnimation(gameState, {
    paused: isDiceActive,
  });
  const isInteractionLocked = isDiceActive;
  const canShowPhaseOverlay =
    !isDiceActive && !movement.isAnimating;

  useAIAutoPlay(engine, gameState, {
    isBlocked: isDiceActive || movement.isAnimating,
  });

  const [openPanel, setOpenPanel] = useState<HudPanelId | null>(
    null
  );

  useEffect(() => {
    if (isDiceActive) {
      setOpenPanel(null);
    }
  }, [isDiceActive]);

  const currentPlayer = getCurrentPlayer(gameState);
  const displayPosition =
    movement.visualPositions.get(currentPlayer.id) ??
    currentPlayer.position;
  const currentTile = getTile(gameState, displayPosition);
  const owner =
    currentTile.property?.ownerId != null
      ? gameState.players.find(
          (player) =>
            player.id === currentTile.property!.ownerId
        ) ?? null
      : null;

  const showAiThinking =
    currentPlayer.isAI &&
    gameState.phase !== Phase.GAME_OVER &&
    gameState.victory === null &&
    !isDiceActive &&
    !movement.isAnimating;

  function togglePanel(panel: HudPanelId) {
    if (isDiceActive) {
      return;
    }

    setOpenPanel((current) =>
      current === panel ? null : panel
    );
  }

  return (
    <div className="game-page">
      <GameControls
        engine={engine}
        onLoad={loadSession}
        onReset={() => resetSession(baseConfig)}
      />

      {gameState.victory && (
        <VictoryBanner
          victory={gameState.victory}
          players={gameState.players}
        />
      )}

      <InteractionBlocker active={isInteractionLocked} />

      {isDiceActive && (
        <DiceRollOverlay
          faces={diceRoll.faces}
          phase={
            diceRoll.phase === "rolling" ? "rolling" : "landed"
          }
          result={diceRoll.result}
        />
      )}

      {showAiThinking && (
        <div className="game-page__ai-toast">
          <AIThinking playerName={currentPlayer.name} />
        </div>
      )}

      <main className="game-page__main">
        <Board
          gameState={gameState}
          visualPositions={movement.visualPositions}
        />
      </main>

      {canShowPhaseOverlay && (
        <GamePhaseOverlay
          gameState={gameState}
          engine={engine}
          currentPlayer={currentPlayer}
          currentTile={currentTile}
        />
      )}

      <GameHud
        gameState={gameState}
        engine={engine}
        currentPlayer={currentPlayer}
        currentTile={currentTile}
        owner={owner}
        openPanel={openPanel}
        onTogglePanel={togglePanel}
        onClosePanel={() => setOpenPanel(null)}
        diceRoll={diceRoll}
        isBlocked={isDiceActive}
      />
    </div>
  );
}
