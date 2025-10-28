import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import pokemonService from "../services/pokemonService";
import type { PokemonEntrenador } from "../types";
import { PokemonCard } from "../components/PokemonCard";
import { FiZap, FiFrown, FiX } from "react-icons/fi";

export function MyPokemon() {
  const { entrenador } = useAuth();
  const [pokemon, setPokemon] = useState<PokemonEntrenador[]>([]);
  const [selectedPokemon, setSelectedPokemon] =
    useState<PokemonEntrenador | null>(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    loadPokemon();
  }, [entrenador]);

  const loadPokemon = async () => {
    if (!entrenador) return;

    try {
      const { pokemon: pokemonList } =
        await pokemonService.getPokemonEntrenador(entrenador.id);
      setPokemon(pokemonList);
    } catch (error) {
      console.error("Error al cargar Pokemon:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRelease = async () => {
    if (!selectedPokemon) return;

    try {
      await pokemonService.liberar(selectedPokemon.id);
      setPokemon((prev) => prev.filter((p) => p.id !== selectedPokemon.id));
      setSelectedPokemon(null);
      setShowConfirm(false);
    } catch (error) {
      console.error("Error al liberar Pokemon:", error);
      alert("Error al liberar el Pokemon");
    }
  };

  const openDetail = (p: PokemonEntrenador) => {
    setSelectedPokemon(p);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-3">
            <FiZap className="w-8 h-8" />
            Mis Pokemon
          </h1>
          <p className="text-gray-600">Tienes {pokemon.length} / 10 Pokemon</p>
        </div>

        {loading ? (
          <div className="text-center text-white text-xl py-12">
            Cargando...
          </div>
        ) : pokemon.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="mb-4">
              <FiFrown className="w-16 h-16 mx-auto text-gray-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              No tienes Pokemon
            </h2>
            <p className="text-gray-600">¡Ve a explorar y captura algunos!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pokemon.map((p) => (
              <PokemonCard
                key={p.id}
                id={p.id}
                idPokedex={p.idPokedex}
                apodo={p.apodo}
                hp={p.hpActual}
                maxHp={p.hpMax}
                attack={p.attack}
                types={p.types}
                onClick={() => openDetail(p)}
                className="hover:scale-105"
              />
            ))}
          </div>
        )}

        {/* Modal de Detalles */}
        {selectedPokemon && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <h2 className="text-3xl font-bold text-gray-800">
                    {selectedPokemon.apodo}
                  </h2>
                  <button
                    onClick={() => setSelectedPokemon(null)}
                    className="text-gray-500 hover:text-gray-700 text-2xl"
                  >
                    <FiX className="w-6 h-6" />
                  </button>
                </div>

                <div className="mb-6">
                  <img
                    src={`https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/showdown/${selectedPokemon.idPokedex}.gif`}
                    
                    alt={selectedPokemon.apodo}
                    className="w-64 h-64 mx-auto"
                  />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600">HP</div>
                    <div className="text-2xl font-bold text-green-600">
                      {selectedPokemon.hpActual} / {selectedPokemon.hpMax}
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600">Ataque</div>
                    <div className="text-2xl font-bold text-red-600">
                      {selectedPokemon.attack}
                    </div>
                  </div>
                </div>

                {/* Types */}
                <div className="mb-6">
                  <h3 className="font-bold text-gray-700 mb-3">Tipos</h3>
                  <div className="flex gap-2">
                    {selectedPokemon.types.map((type) => (
                      <span
                        key={type.id}
                        className="px-4 py-2 rounded-full text-white font-bold uppercase text-sm"
                        style={{
                          backgroundColor:
                            type.name === "grass"
                              ? "#78C850"
                              : type.name === "fire"
                              ? "#F08030"
                              : type.name === "water"
                              ? "#6890F0"
                              : "#A8A878",
                        }}
                      >
                        {type.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Moves */}
                <div className="mb-6">
                  <h3 className="font-bold text-gray-700 mb-3">Movimientos</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedPokemon.moves.map((move) => (
                      <div
                        key={move.id}
                        className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3"
                      >
                        <div className="font-bold text-gray-800">
                          {move.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          Poder: {move.power || "-"} | Tipo:{" "}
                          {typeof move.type === "string"
                            ? move.type
                            : move.type.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                  <button
                    onClick={() => setSelectedPokemon(null)}
                    className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600"
                  >
                    Cerrar
                  </button>
                  <button
                    onClick={() => setShowConfirm(true)}
                    className="flex-1 bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700"
                  >
                    Liberar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showConfirm && selectedPokemon && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md">
              <h3 className="text-2xl font-bold text-gray-800 mb-4">
                ¿Liberar a {selectedPokemon.apodo}?
              </h3>
              <p className="text-gray-600 mb-6">
                Esta acción no se puede deshacer.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleRelease}
                  className="flex-1 bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
