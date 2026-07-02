import type { Tile } from "@/engine/domain/Tile";
import type { Player } from "@/engine/domain/Player";

import { GROUP_COLORS, TILE_TYPE_COLORS } from "@/constants/colors";

import "./LandCard.css";

export interface LandCardProps {
  tile: Tile;
  owner: Player | null;
}

export function LandCard({ tile, owner }: LandCardProps) {
  const headerColor =
    (tile.group && GROUP_COLORS[tile.group]) ||
    TILE_TYPE_COLORS[tile.type] ||
    "#888";
  const property = tile.property;

  return (
    <section className="land-card">
      <h2 className="land-card__title">当前格子</h2>
      <div className="land-card__card">
        {property && (
          <div
            className="land-card__header"
            style={{ background: headerColor }}
          />
        )}
        <div className="land-card__body">
          <h3 className="land-card__name">{tile.name}</h3>
          {property && (
            <>
              <p className="land-card__price">
                地价 ${property.price}
              </p>
              {property.level > 0 && (
                <p className="land-card__level">
                  建筑等级: {property.level}
                  {property.level >= 5 ? " (旅馆)" : ""}
                </p>
              )}
              {property.mortgaged && (
                <p className="land-card__mortgaged">
                  已抵押
                </p>
              )}
              <p className="land-card__owner">
                {owner
                  ? `归属: ${owner.name}`
                  : "待售"}
              </p>
            </>
          )}
          {!property && (
            <p className="land-card__type">{tile.type}</p>
          )}
        </div>
      </div>
    </section>
  );
}
