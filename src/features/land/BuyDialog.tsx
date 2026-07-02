import { canBuy } from "@/engine/rules/land";

import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";
import type { Tile } from "@/engine/domain/Tile";

import "./BuyDialog.css";

export interface BuyDialogProps {
  gameState: GameState;
  player: Player;
  tile: Tile;
  onBuy: () => void;
  onDecline: () => void;
}

export function BuyDialog({
  gameState,
  player,
  tile,
  onBuy,
  onDecline,
}: BuyDialogProps) {
  const price = tile.property?.price ?? 0;
  const canAfford = canBuy(
    gameState,
    player.id,
    tile.id
  );

  return (
    <section className="buy-dialog">
      <h3 className="buy-dialog__title">购买地产?</h3>
      <p className="buy-dialog__text">
        是否购买 <strong>{tile.name}</strong>，价格
        ${price}？
      </p>
      {!canAfford && (
        <p className="buy-dialog__warn">资金不足</p>
      )}
      <div className="buy-dialog__actions">
        <button
          type="button"
          onClick={onBuy}
          disabled={!canAfford}
        >
          购买 ${price}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onDecline}
        >
          放弃
        </button>
      </div>
    </section>
  );
}
