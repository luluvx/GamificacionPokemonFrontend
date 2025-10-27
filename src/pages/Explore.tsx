import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import pokemonService from "../services/pokemonService";
import type { PokemonSalvaje } from "../types";
import { PokemonCard } from "../components/PokemonCard";
import { FiGlobe, FiSearch, FiAlertTriangle } from "react-icons/fi";

export function Explore() {
  const navigate = useNavigate();
  const [wildPokemon, setWildPokemon] = useState<PokemonSalvaje | null>(null);
  const [loading, setLoading] = useState(false);

  const searchWildPokemon = async () => {
    setLoading(true);
    try {
      const pokemon = await pokemonService.generarSalvaje();
      setWildPokemon(pokemon);
    } catch (error) {
      console.error("Error al generar Pokemon salvaje:", error);
      alert("Error al buscar Pokemon");
    } finally {
      setLoading(false);
    }
  };

  const startBattle = () => {
    if (wildPokemon) {
      navigate("/battle", { state: { wildPokemon } });
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/90 rounded-xl shadow-lg p-8 mb-8 border-4 border-yellow-300">
          <h1 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-3">
            <FiGlobe className="w-8 h-8" />
            Explorar
          </h1>
          <p className="text-gray-600">
            Busca Pokemon salvajes y ¡captura nuevos compañeros!
          </p>
        </div>

        {/* Search Button */}
        <div className="bg-white/95 rounded-xl shadow-lg p-8 mb-8 text-center border-2 border-gray-200">
          {!wildPokemon ? (
            <div>
              <div className="mb-4">
                <FiSearch className="w-16 h-16 mx-auto text-gray-700" />
              </div>
              <p className="text-gray-600 mb-6">
                Presiona el botón para buscar un Pokemon salvaje
              </p>
              <button
                onClick={searchWildPokemon}
                disabled={loading}
                className="bg-red-600 text-white font-bold px-8 py-4 rounded-full hover:bg-red-700 transition disabled:bg-gray-400 text-lg"
              >
                {loading ? "Buscando..." : "¡Buscar Pokemon!"}
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-4">
                <FiAlertTriangle className="w-12 h-12 mx-auto text-yellow-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                ¡Un {wildPokemon.name} salvaje apareció!
              </h2>

              <div className="max-w-md mx-auto mb-6">
                <PokemonCard
                  idPokedex={wildPokemon.id}
                  name={wildPokemon.name}
                  hp={wildPokemon.hp}
                  attack={wildPokemon.attack}
                  types={wildPokemon.types}
                />
              </div>

              <div className="flex gap-4 justify-center">
                <button
                  onClick={startBattle}
                  className="bg-red-600 text-white font-bold px-8 py-4 rounded-full hover:bg-red-700 transition text-lg shadow-md border-2 border-white/30"
                >
                  ¡Combatir!
                </button>
                <button
                  onClick={() => setWildPokemon(null)}
                  className="bg-gray-500 text-white font-bold px-8 py-4 rounded-full hover:bg-gray-600 transition text-lg shadow-md"
                >
                  Huir
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
