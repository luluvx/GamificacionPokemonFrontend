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
    if (!selectedPokemon || !wildPokemon || gameState !== "battle") {
      return;
    }

    setShowMoves(false);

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
      if (entrenador) {
        pokemonService.terminarCombate(
          selectedPokemon.id,
          selectedPokemon.hpActual,
          entrenador.id
        );
      }
      return;
    }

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
            if (entrenador && selectedPokemon) {
              pokemonService.terminarCombate(
                selectedPokemon.id,
                selectedPokemon.hpActual,
                entrenador.id
              );
            }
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

  // colores para barras de HP: verde >50, amarillo >20, rojo <=20
  const wildBarColor =
    wildHPPercent > 50
      ? "bg-emerald-500"
      : wildHPPercent > 20
      ? "bg-amber-400"
      : "bg-red-500";
  const myBarColor =
    myHPPercent > 50
      ? "bg-emerald-500"
      : myHPPercent > 20
      ? "bg-amber-400"
      : "bg-red-500";

  // Mapea el nombre del tipo a una clase de fondo (usar para rectángulo de color)
  const getTypeBg = (typeName?: string) => {
    switch (typeName) {
      case "fire":
        return "bg-red-500";
      case "water":
        return "bg-blue-500";
      case "grass":
        return "bg-green-500";
      case "electric":
        return "bg-yellow-400";
      case "psychic":
        return "bg-pink-500";
      case "ice":
        return "bg-cyan-400";
      case "dragon":
        return "bg-purple-700";
      case "dark":
        return "bg-gray-900";
      case "fairy":
        return "bg-pink-300";
      case "fighting":
        return "bg-orange-600";
      case "flying":
        return "bg-blue-300";
      case "steel":
        return "bg-slate-400";
      default:
        return "bg-gray-400";
    }
  };

  // Mapea el nombre del tipo a una clase de borde (misma paleta que getTypeBg)
  const getTypeBorder = (typeName?: string) => {
    switch (typeName) {
      case "fire":
        return "border-red-500";
      case "water":
        return "border-blue-500";
      case "grass":
        return "border-green-500";
      case "electric":
        return "border-yellow-400";
      case "psychic":
        return "border-pink-500";
      case "ice":
        return "border-cyan-400";
      case "dragon":
        return "border-purple-700";
      case "dark":
        return "border-gray-900";
      case "fairy":
        return "border-pink-300";
      case "fighting":
        return "border-orange-600";
      case "flying":
        return "border-blue-300";
      case "steel":
        return "border-slate-400";
      default:
        return "border-gray-700";
    }
  };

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
              {/* Battle Arena - estilo Pokémon */}
              <div className="bg-linear-to-b from-sky-50 to-slate-100 rounded-2xl shadow-2xl p-6 mb-6">
                <div className="relative bg-linear-to-b from-[#f6f4ef] via-[#efe8da] to-[#f6f4ef] rounded-xl p-6 border-4 border-gray-300">
                  {/* Enemigo arriba derecha */}
                  <div className="flex justify-end items-start mb-2">
                    <div className="text-right mr-4">
                      <div className="text-sm font-bold text-gray-800 uppercase">
                        {wildPokemon.name}
                      </div>
                      <div className="text-xs text-gray-600">
                        Lv {Math.max(1, Math.floor(wildPokemon.hp / 10))}
                      </div>
                      <div className="mt-2 w-48 bg-gray-300 rounded-full h-3 overflow-hidden border border-gray-400">
                        <div
                          className={`h-3 ${wildBarColor} transition-all`}
                          style={{
                            width: `${Math.max(5, Math.round(wildHPPercent))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${wildPokemon.id}.png`}
                      onError={(e) => {
                        (
                          e.target as HTMLImageElement
                        ).src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${wildPokemon.id}.png`;
                      }}
                      alt={wildPokemon.name}
                      className="w-36 h-36 drop-shadow-lg"
                    />
                  </div>

                  {/* Jugador abajo izquierda */}
                  <div className="flex items-center gap-4 mt-12">
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${selectedPokemon.idPokedex}.png`}
                      onError={(e) => {
                        (
                          e.target as HTMLImageElement
                        ).src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${selectedPokemon.idPokedex}.png`;
                      }}
                      alt={selectedPokemon.apodo}
                      className="w-40 h-40 -translate-y-4 drop-shadow-md"
                    />

                    <div className="flex-1">
                      <div className="text-sm font-bold text-gray-800 uppercase">
                        {selectedPokemon.apodo}
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        Lv {Math.max(1, Math.floor(selectedPokemon.hpMax / 10))}
                      </div>
                      <div className="w-full bg-gray-300 rounded-full h-3 overflow-hidden border border-gray-400">
                        <div
                          className={`h-3 ${myBarColor} transition-all`}
                          style={{
                            width: `${Math.max(5, Math.round(myHPPercent))}%`,
                          }}
                        />
                      </div>
                      <div className="text-xs text-gray-700 mt-1">
                        {myHP} / {selectedPokemon.hpMax} HP
                      </div>
                    </div>
                  </div>
                  {gameState === "battle" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-transparent">
                      <div className="p-0 rounded-none md:col-span-2">
                        <div className="rounded-md bg-white text-black p-3 font-bold text-lg border-2 border-gray-700 w-full h-full">
                          ¿Qué hará{" "}
                          {String(selectedPokemon.apodo).toUpperCase()}?
                          <div className="mt-2 text-sm text-gray-700 bg-white p-2 border-2 border-gray-700 rounded-sm">
                            Selecciona una acción: Atacar, Curar, Capturar o
                            Huir.
                          </div>
                        </div>
                      </div>
                      {/* botones: sólo mostrar si NO estamos viendo movimientos */}
                      {!showMoves && (
                        <div className="grid grid-cols-2 gap-2 md:col-span-2">
                          <button
                            onClick={() => setShowMoves(true)}
                            className="w-full py-4 rounded-md border-2 border-gray-700 bg-white text-black font-bold shadow-sm text-lg"
                          >
                            Atacar
                          </button>
                          <button
                            onClick={useCura}
                            disabled={
                              curas === 0 || myHP === selectedPokemon.hpMax
                            }
                            className="w-full py-4 rounded-md border-2 border-gray-700 bg-white text-black font-bold disabled:opacity-50 text-lg"
                          >
                            Curar ({curas})
                          </button>
                          <button
                            onClick={tryCapture}
                            disabled={loading}
                            className="w-full py-4 rounded-md border-2 border-gray-700 bg-white text-black font-bold disabled:opacity-50 text-lg"
                          >
                            Capturar
                          </button>
                          <button
                            onClick={endBattle}
                            className="w-full py-4 rounded-md border-2 border-gray-700 bg-white text-black font-bold text-lg"
                          >
                            Huir
                          </button>
                        </div>
                      )}
                      {showMoves && (
                        <div className="md:col-span-2 mt-3 grid grid-cols-2 gap-2">
                          {selectedPokemon.moves &&
                          selectedPokemon.moves.length > 0 ? (
                            selectedPokemon.moves
                              .slice(0, 4)
                              .map((move, idx) => {
                                const typeName =
                                  typeof move.type === "string"
                                    ? move.type
                                    : move.type?.name;
                                const typeDisplay = typeName ?? "-";

                                return (
                                  <button
                                    key={move.id || idx}
                                    onClick={() => attack(move)}
                                    className={`flex items-center justify-between gap-3 p-3 rounded-sm border-4 bg-white text-black hover:scale-[1.01] transition-transform ${getTypeBorder(
                                      typeName
                                    )}`}
                                  >
                                    <div>
                                      <div className="font-bold text-base">
                                        {move.name}
                                      </div>
                                      <div className="text-xs text-gray-600 flex items-center">
                                        <span
                                          className={`inline-block px-2 py-0.5 ml-2 text-xs font-semibold rounded ${getTypeBg(
                                            typeName
                                          )} ${
                                            typeName === "electric"
                                              ? "text-black"
                                              : "text-white"
                                          }`}
                                        >
                                          {typeDisplay}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-sm font-bold">
                                        Pwr {move.power ?? "-"}
                                      </div>
                                      {/* <div className="text-xs text-gray-500">
                                        Pwr {move.power ?? "-"}
                                      </div> */}
                                    </div>
                                  </button>
                                );
                              })
                          ) : (
                            <div className="col-span-2 text-center text-gray-600 py-4">
                              Este Pokemon no tiene movimientos disponibles
                            </div>
                          )}
                          {/* Botón cancelar para volver al menú principal de acciones */}
                          <div className="col-span-2">
                            <button
                              onClick={() => setShowMoves(false)}
                              className="w-full py-3 mt-1 rounded-md border-2 border-gray-700 bg-white text-black font-bold text-lg"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Battle Log (estilo caja de diálogo Pokémon clásico) */}
              <div className="bg-white text-black rounded-lg p-4 mb-4 h-44 overflow-y-auto border-4 border-blue-700/70 shadow-md">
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
                        : "text-black"
                    }`}
                  >
                    {log.message}
                  </div>
                ))}
              </div>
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
