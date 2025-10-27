import type { PokemonType } from "../types";
import { TypeBadge } from "./TypeBadge";

interface PokemonCardProps {
  id?: number;
  idPokedex?: number;
  name?: string;
  apodo?: string;
  hp: number;
  maxHp?: number;
  attack: number;
  types: PokemonType[];
  imageUrl?: string;
  onClick?: () => void;
  className?: string;
}

export function PokemonCard({
  idPokedex,
  name,
  apodo,
  hp,
  maxHp,
  attack,
  types,
  onClick,
  className = "",
}: PokemonCardProps) {
  const displayName = apodo || name || "Pokemon";
  const pokemonId = idPokedex || 1;
  // Use jsDelivr CDN for GitHub-hosted sprites to reduce rate-limiting (429) issues.
  const imageUrl = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${pokemonId}.png`;

  const hpPercentage = maxHp ? (hp / maxHp) * 100 : 100;
  const hpColor =
    hpPercentage > 50
      ? "bg-green-500"
      : hpPercentage > 25
      ? "bg-yellow-500"
      : "bg-red-500";

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] overflow-hidden transition-transform hover:scale-105 ${
        onClick ? "cursor-pointer" : ""
      } ${className}`}
    >
      <div className="p-4 bg-[linear-gradient(180deg,#f7fafc,rgba(255,255,255,0.6))] relative">
        <img
          src={imageUrl}
          alt={displayName}
          className="w-full h-48 object-contain drop-shadow-lg"
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            // track attempts via dataset to try multiple fallbacks before final placeholder
            const attempt = img.dataset.attempt
              ? Number(img.dataset.attempt)
              : 0;

            if (attempt === 0) {
              // first fallback: use the Showdown gif (different path / hosting)
              img.dataset.attempt = "1";
              img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${pokemonId}.gif`;
            } else {
              // final fallback: generic placeholder
              img.src =
                "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/0.png";
            }
          }}
        />
      </div>

      <div className="p-4 bg-white">
        <h3 className="text-xl font-bold text-gray-800 mb-2">{displayName}</h3>

        <div className="mb-3">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span className="font-semibold">HP</span>
            <span className="font-medium">{maxHp ? `${hp}/${maxHp}` : hp}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden border border-gray-300">
            <div
              className={`h-3 rounded-full transition-all ${hpColor}`}
              style={{ width: `${Math.min(hpPercentage, 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between mb-3">
          <div className="text-sm">
            <span className="text-gray-600">ATK:</span>
            <span className="ml-2 font-bold text-red-600">{attack}</span>
          </div>
          <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            #{pokemonId}
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {types.map((type) => (
            <TypeBadge key={type.id} type={type.name} />
          ))}
        </div>
      </div>
    </div>
  );
}
