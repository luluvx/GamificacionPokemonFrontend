import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import pokemonService from "../services/pokemonService";
import type { PokemonSalvaje, PokemonEntrenador, Move } from "../types";
import { calculateDamage, attemptCapture } from "../utils/battleLogic";
import { getEffectivenessMessage } from "../services/typeService";
import { TypeBadge } from "../components/TypeBadge";

type BattleLog = {
  message: string;
  type: "info" | "damage" | "effectiveness" | "success" | "error";
};

export function Battle() {
  const location = useLocation();
  const navigate = useNavigate();
  const { entrenador, refreshEntrenador } = useAuth();

  const wildPokemon = location.state?.wildPokemon as PokemonSalvaje | undefined;

  const [myPokemon, setMyPokemon] = useState<PokemonEntrenador[]>([]);
  const [selectedPokemon, setSelectedPokemon] =
    useState<PokemonEntrenador | null>(null);
  const [wildHP, setWildHP] = useState(0);
  const [myHP, setMyHP] = useState(0);
  const [battleLogs, setBattleLogs] = useState<BattleLog[]>([]);
  const [gameState, setGameState] = useState<
    "setup" | "battle" | "victory" | "defeat"
  >("setup");
  const [showMoves, setShowMoves] = useState(false);
  const [curas, setCuras] = useState(2); // empieza con 2 curas
  const [loading, setLoading] = useState(false);
  // Refs to keep latest values inside interval callbacks
  const myHPRef = useRef(myHP);
  const wildHPRef = useRef(wildHP);
  const selectedPokemonRef = useRef(selectedPokemon);
  const gameStateRef = useRef(gameState);
  const enemyIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!wildPokemon) {
      navigate("/explore");
      return;
    }

    setWildHP(wildPokemon.hp);
    loadMyPokemon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedPokemon) {
      setMyHP(selectedPokemon.hpActual);
    }
  }, [selectedPokemon]);

  // keep refs up to date so interval callbacks use latest values
  useEffect(() => {
    myHPRef.current = myHP;
  }, [myHP]);
  useEffect(() => {
    wildHPRef.current = wildHP;
  }, [wildHP]);
  useEffect(() => {
    selectedPokemonRef.current = selectedPokemon;
  }, [selectedPokemon]);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const loadMyPokemon = async () => {
    if (!entrenador) return;

    try {
      const { pokemon } = await pokemonService.getPokemonEntrenador(
        entrenador.id
      );
      setMyPokemon(pokemon.filter((p) => p.hpActual > 0));
    } catch (error) {
      console.error("Error al cargar Pokemon:", error);
    }
  };

  const addLog = (message: string, type: BattleLog["type"] = "info") => {
    setBattleLogs((prev) => [...prev, { message, type }]);
  };

  const startBattle = () => {
    if (!selectedPokemon) {
      alert("Selecciona un Pokemon primero");
      return;
    }

    setGameState("battle");
    addLog(`¡${selectedPokemon.apodo} VS ${wildPokemon!.name}!`, "info");
  };

  const attack = (move: Move) => {
    console.log("=== ATTACK CALLED ===");
    console.log("Move:", move);
    console.log("Selected Pokemon:", selectedPokemon);
    console.log("Wild Pokemon:", wildPokemon);
    console.log("Game State:", gameState);

    if (!selectedPokemon || !wildPokemon || gameState !== "battle") {
      console.log("Attack blocked! Reason:", {
        noSelectedPokemon: !selectedPokemon,
        noWildPokemon: !wildPokemon,
        wrongState: gameState !== "battle",
      });
      return;
    }

    setShowMoves(false);

    // Ataque del jugador
    const myDamage = calculateDamage(
      {
        name: selectedPokemon.apodo,
        hp: myHP,
        maxHp: selectedPokemon.hpMax,
        attack: selectedPokemon.attack,
        types: selectedPokemon.types,
        moves: selectedPokemon.moves,
      },
      {
        name: wildPokemon.name,
        hp: wildHP,
        maxHp: wildPokemon.hp,
        attack: wildPokemon.attack,
        types: wildPokemon.types,
        moves: wildPokemon.moves,
      },
      move
    );

    addLog(`${selectedPokemon.apodo} usó ${move.name}!`, "info");

    if (myDamage.damage > 0) {
      addLog(`Causó ${myDamage.damage} de daño`, "damage");
      if (myDamage.effectiveness !== 1) {
        addLog(
          getEffectivenessMessage(myDamage.effectiveness),
          "effectiveness"
        );
      }
    }

    const newWildHP = Math.max(0, wildHP - myDamage.damage);
    setWildHP(newWildHP);

    // Si el Pokemon salvaje fue derrotado
    if (newWildHP === 0) {
      addLog(`¡${wildPokemon.name} fue derrotado!`, "success");
      setGameState("victory");
      return;
    }

    // Nota: el contraataque puntual fue removido.
    // El Pokemon salvaje atacará automáticamente cada 5s (ver efecto que inicia el intervalo cuando
    // el estado de la batalla cambia a 'battle'). Esto simula un combate simultáneo.
  };

  // Inicia/Detiene el intervalo del enemigo cuando la batalla empieza/termina
  useEffect(() => {
    if (gameState === "battle") {
      // start interval (every 5s)
      if (enemyIntervalRef.current) {
        clearInterval(enemyIntervalRef.current);
      }

      const attackFn = () => {
        const sp = selectedPokemonRef.current;
        const wp = wildPokemon;

        if (!sp || !wp) return;
        if (gameStateRef.current !== "battle") return;
        if (wildHPRef.current <= 0) return;
        if (myHPRef.current <= 0) return;

        const wildMove = wp.moves[Math.floor(Math.random() * wp.moves.length)];

        const wildDamage = calculateDamage(
          {
            name: wp.name,
            hp: wildHPRef.current,
            maxHp: wp.hp,
            attack: wp.attack,
            types: wp.types,
            moves: wp.moves,
          },
          {
            name: sp.apodo,
            hp: myHPRef.current,
            maxHp: sp.hpMax,
            attack: sp.attack,
            types: sp.types,
            moves: sp.moves,
          },
          wildMove
        );

        addLog(`${wp.name} usó ${wildMove.name}!`, "info");

        if (wildDamage.damage > 0) {
          addLog(`Te causó ${wildDamage.damage} de daño`, "damage");
          if (wildDamage.effectiveness !== 1) {
            addLog(
              getEffectivenessMessage(wildDamage.effectiveness),
              "effectiveness"
            );
          }
        }

        setMyHP((prev) => {
          const newMyHP = Math.max(0, prev - wildDamage.damage);
          if (newMyHP === 0) {
            addLog(`${sp.apodo} fue derrotado!`, "error");
            setGameState("defeat");
          }
          return newMyHP;
        });
      };

      const id = window.setInterval(attackFn, 5000);
      enemyIntervalRef.current = id;
    } else {
      if (enemyIntervalRef.current) {
        clearInterval(enemyIntervalRef.current);
        enemyIntervalRef.current = null;
      }
    }

    // cleanup on unmount
    return () => {
      if (enemyIntervalRef.current) {
        clearInterval(enemyIntervalRef.current);
        enemyIntervalRef.current = null;
      }
    };
  }, [gameState, wildPokemon]);

  const useCura = () => {
    if (curas === 0) {
      addLog("¡No te quedan curas!", "error");
      return;
    }

    if (!selectedPokemon) return;

    const healAmount = Math.min(50, selectedPokemon.hpMax - myHP);
    setMyHP((prev) => Math.min(prev + 50, selectedPokemon.hpMax));
    setCuras((prev) => prev - 1);
    addLog(`${selectedPokemon.apodo} recuperó ${healAmount} HP`, "success");
  };

  const tryCapture = async () => {
    if (!wildPokemon || !entrenador || !selectedPokemon) return;

    setLoading(true);

    try {
      // Verificar si puede capturar (máximo 10)
      if (myPokemon.length >= 10) {
        addLog("¡Ya tienes 10 Pokemon! No puedes capturar más.", "error");
        setLoading(false);
        return;
      }

      // Intentar captura
      const captured = attemptCapture(
        {
          name: wildPokemon.name,
          hp: wildHP,
          maxHp: wildPokemon.hp,
          attack: wildPokemon.attack,
          types: wildPokemon.types,
          moves: wildPokemon.moves,
        },
        wildPokemon.capture_rate
      );

      if (captured) {
        // Captura exitosa - registrar en backend
        await pokemonService.atrapar({
          entrenadorId: entrenador.id,
          apodo: wildPokemon.name,
          vidaMax: wildPokemon.hp,
          ataque: wildPokemon.attack,
          idPokedex: wildPokemon.id,
          movimientos: wildPokemon.moves.map((m) => m.id),
        });

        addLog(`¡Capturaste a ${wildPokemon.name}!`, "success");
        setGameState("victory");
      } else {
        addLog(`${wildPokemon.name} escapó de la Pokébola...`, "error");
      }
    } catch (error: any) {
      addLog(error.response?.data?.message || "Error al capturar", "error");
    } finally {
      setLoading(false);
    }
  };

  const endBattle = () => {
    refreshEntrenador();
    navigate("/dashboard");
  };

  if (!wildPokemon) {
    return null;
  }

  const wildHPPercent = (wildHP / wildPokemon.hp) * 100;
  const myHPPercent = selectedPokemon
    ? (myHP / selectedPokemon.hpMax) * 100
    : 0;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        {gameState === "setup" && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Selecciona tu Pokemon
            </h2>

            {myPokemon.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">
                  No tienes Pokemon disponibles para combatir
                </p>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
                >
                  Volver
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {myPokemon.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPokemon(p)}
                      className={`border-4 rounded-xl p-4 cursor-pointer transition-all ${
                        selectedPokemon?.id === p.id
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-300 hover:border-blue-300"
                      }`}
                    >
                      <img
                        src={`https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/showdown/${p.idPokedex}.gif`}
                        alt={p.apodo}
                        className="w-full h-40 object-contain mb-3"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const attempt = img.dataset.attempt
                            ? Number(img.dataset.attempt)
                            : 0;
                          if (attempt === 0) {
                            img.dataset.attempt = "1";
                            img.src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${p.idPokedex}.png`;
                          } else {
                            img.src =
                              "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/0.png";
                          }
                        }}
                      />
                      <h3 className="text-lg font-bold text-center">
                        {p.apodo}
                      </h3>
                      <div className="text-sm text-gray-600 text-center">
                        HP: {p.hpActual}/{p.hpMax} | ATK: {p.attack}
                      </div>
                      <div className="flex gap-1 mt-2 justify-center flex-wrap">
                        {p.types.map((t) => (
                          <TypeBadge key={t.id} type={t.name} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => navigate("/explore")}
                    className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={startBattle}
                    disabled={!selectedPokemon}
                    className="flex-1 bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 disabled:bg-gray-400"
                  >
                    ¡Comenzar Batalla!
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {(gameState === "battle" ||
          gameState === "victory" ||
          gameState === "defeat") &&
          selectedPokemon && (
            <div>
              {/* Battle Arena */}
              <div className="bg-gradient-to-b from-green-100 to-green-200 rounded-xl shadow-lg p-8 mb-6">
                <div className="grid grid-cols-2 gap-8">
                  {/* Wild Pokemon */}
                  <div className="text-center">
                    <div className="bg-white rounded-lg p-4 mb-4">
                      <h3 className="font-bold text-lg mb-2">
                        {wildPokemon.name}
                      </h3>
                      <img
                        src={`https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/showdown/${wildPokemon.id}.gif`}
                        alt={wildPokemon.name}
                        className="w-48 h-48 mx-auto"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const attempt = img.dataset.attempt
                            ? Number(img.dataset.attempt)
                            : 0;
                          if (attempt === 0) {
                            img.dataset.attempt = "1";
                            img.src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${wildPokemon.id}.png`;
                          } else {
                            img.src =
                              "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/0.png";
                          }
                        }}
                      />
                      <div className="mt-4">
                        <div className="text-sm text-gray-600 mb-1">
                          HP: {wildHP}/{wildPokemon.hp}
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`h-3 rounded-full transition-all ${
                              wildHPPercent > 50
                                ? "bg-green-500"
                                : wildHPPercent > 25
                                ? "bg-yellow-500"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${wildHPPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* My Pokemon */}
                  <div className="text-center">
                    <div className="bg-white rounded-lg p-4 mb-4">
                      <h3 className="font-bold text-lg mb-2">
                        {selectedPokemon.apodo}
                      </h3>
                      <img
                        src={`https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/showdown/${selectedPokemon.idPokedex}.gif`}
                        alt={selectedPokemon.apodo}
                        className="w-48 h-48 mx-auto"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const attempt = img.dataset.attempt
                            ? Number(img.dataset.attempt)
                            : 0;
                          if (attempt === 0) {
                            img.dataset.attempt = "1";
                            img.src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${selectedPokemon.idPokedex}.png`;
                          } else {
                            img.src =
                              "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/0.png";
                          }
                        }}
                      />
                      <div className="mt-4">
                        <div className="text-sm text-gray-600 mb-1">
                          HP: {myHP}/{selectedPokemon.hpMax}
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className={`h-3 rounded-full transition-all ${
                              myHPPercent > 50
                                ? "bg-green-500"
                                : myHPPercent > 25
                                ? "bg-yellow-500"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${myHPPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Battle Log */}
              <div className="bg-gray-800 text-white rounded-xl p-6 mb-6 h-48 overflow-y-auto">
                {battleLogs.map((log, idx) => (
                  <div
                    key={idx}
                    className={`mb-2 ${
                      log.type === "damage"
                        ? "text-red-400"
                        : log.type === "success"
                        ? "text-green-400"
                        : log.type === "effectiveness"
                        ? "text-yellow-400"
                        : log.type === "error"
                        ? "text-red-500"
                        : "text-white"
                    }`}
                  >
                    {log.message}
                  </div>
                ))}
              </div>

              {/* Actions */}
              {gameState === "battle" && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <button
                      onClick={() => setShowMoves(!showMoves)}
                      className="bg-red-600 text-white font-bold py-4 rounded-lg hover:bg-red-700"
                    >
                      Atacar
                    </button>
                    <button
                      onClick={useCura}
                      disabled={curas === 0 || myHP === selectedPokemon.hpMax}
                      className="bg-green-600 text-white font-bold py-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                    >
                      Curar ({curas})
                    </button>
                    <button
                      onClick={tryCapture}
                      disabled={loading}
                      className="bg-yellow-600 text-white font-bold py-4 rounded-lg hover:bg-yellow-700 disabled:bg-gray-400"
                    >
                      Capturar
                    </button>
                    <button
                      onClick={endBattle}
                      className="bg-gray-600 text-white font-bold py-4 rounded-lg hover:bg-gray-700"
                    >
                      Huir
                    </button>
                  </div>

                  {/* Move Selection */}
                  {showMoves && (
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      {selectedPokemon.moves &&
                      selectedPokemon.moves.length > 0 ? (
                        selectedPokemon.moves.map((move) => (
                          <button
                            key={move.id}
                            onClick={() => {
                              console.log("Move clicked:", move);
                              attack(move);
                            }}
                            className="bg-blue-100 border-2 border-blue-300 p-4 rounded-lg hover:bg-blue-200 text-left"
                          >
                            <div className="font-bold">{move.name}</div>
                            <div className="text-sm text-gray-600">
                              Poder: {move.power || "-"}
                            </div>
                            <TypeBadge type={move.type} />
                          </button>
                        ))
                      ) : (
                        <div className="col-span-2 text-center text-gray-600 py-4">
                          Este Pokemon no tiene movimientos disponibles
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Victory/Defeat */}
              {(gameState === "victory" || gameState === "defeat") && (
                <div className="bg-white rounded-xl shadow-lg p-8 text-center">
                  <h2 className="text-3xl font-bold mb-4">
                    {gameState === "victory" ? "¡Victoria!" : "¡Derrota!"}
                  </h2>
                  <button
                    onClick={endBattle}
                    className="bg-blue-600 text-white font-bold px-8 py-3 rounded-lg hover:bg-blue-700"
                  >
                    Continuar
                  </button>
                </div>
              )}
            </div>
          )}
      </div>
    </Layout>
  );
}
