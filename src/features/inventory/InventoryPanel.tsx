import { groupInventory, getItem, ITEMS } from "@/data/items";

import type { Player } from "@/engine/domain/Player";

import "./InventoryPanel.css";

export interface InventoryPanelProps {
  player: Player;
}

export function InventoryPanel({ player }: InventoryPanelProps) {
  const counts = groupInventory(player.inventory);
  const isEmpty = player.inventory.length === 0;

  return (
    <section className="inventory-panel">
      <h2 className="inventory-panel__title">背包</h2>

      {isEmpty ? (
        <div className="inventory-panel__empty">
          <span className="inventory-panel__empty-icon">🎒</span>
          <p>背包是空的</p>
          <p className="inventory-panel__hint">
            在商店或黑市可购买免租卡、废弃卡、夺取卡
          </p>
        </div>
      ) : (
        <ul className="inventory-panel__list">
          {[...counts.entries()].map(([itemId, count]) => {
            const item = getItem(itemId);

            return (
              <li
                key={itemId}
                className="inventory-panel__item"
              >
                <span className="inventory-panel__icon">
                  {item.icon}
                </span>
                <div className="inventory-panel__meta">
                  <span className="inventory-panel__name">
                    {item.name}
                    {count > 1 && ` ×${count}`}
                  </span>
                  <span className="inventory-panel__desc">
                    {item.description}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="inventory-panel__catalog">
        <h3 className="inventory-panel__catalog-title">
          道具图鉴
        </h3>
        <ul className="inventory-panel__catalog-list">
          {ITEMS.map((item) => (
            <li
              key={item.id}
              className="inventory-panel__catalog-item"
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
              <span className="inventory-panel__price">
                ${item.shopPrice}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
