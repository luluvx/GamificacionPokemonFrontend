import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import objetoService from "../services/objetoService";
import type { Objeto } from "../types";
import { FiShoppingBag, FiDollarSign } from "react-icons/fi";
import { FaBullseye, FaBoxOpen } from "react-icons/fa";
import { GiHealthPotion } from "react-icons/gi";

export function Shop() {
  const { entrenador, refreshEntrenador } = useAuth();
  const [objetos, setObjetos] = useState<Objeto[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [selectedObjeto, setSelectedObjeto] = useState<Objeto | null>(null);
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    loadObjetos();
  }, []);

  const loadObjetos = async () => {
    try {
      const items = await objetoService.listarObjetos();
      setObjetos(items);
    } catch (error) {
      console.error("Error al cargar objetos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async () => {
    if (!selectedObjeto || !entrenador) return;

    const totalCost = selectedObjeto.precio * cantidad;

    if (totalCost > entrenador.pokedolares) {
      alert("No tienes suficientes Pokédolares");
      return;
    }

    setBuying(true);
    try {
      await objetoService.comprarObjeto({
        entrenadorId: entrenador.id,
        objetoId: selectedObjeto.id,
        cantidad,
      });

      await refreshEntrenador();
      setSelectedObjeto(null);
      setCantidad(1);
      alert("¡Compra exitosa!");
    } catch (error: any) {
      alert(error.response?.data?.error || "Error al comprar");
    } finally {
      setBuying(false);
    }
  };

  const getIcon = (tipo: string) => {
    switch (tipo) {
      case "pokebola":
        return <FaBullseye className="w-12 h-12 mx-auto text-white" />;
      case "cura":
        return <GiHealthPotion className="w-12 h-12 mx-auto text-white" />;
      default:
        return <FaBoxOpen className="w-12 h-12 mx-auto text-white" />;
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/95 rounded-xl shadow-lg p-8 mb-8 border-4 border-yellow-300">
          <h1 className="text-3xl font-bold text-gray-800 mb-4 flex items-center gap-3">
            <FiShoppingBag className="w-8 h-8" />
            Tienda Pokemon
          </h1>
          <p className="text-gray-600">
            Tus Pokédolares:{" "}
            <span className="font-bold text-yellow-600">
              <FiDollarSign className="inline w-4 h-4 mr-1" />{" "}
              {entrenador?.pokedolares || 0}
            </span>
          </p>
        </div>

        {loading ? (
          <div className="text-center text-white text-xl py-12">
            Cargando...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {objetos.map((objeto) => (
              <div
                key={objeto.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-gray-200"
              >
                <div className="p-6 text-center bg-[linear-gradient(180deg,#dbeafe,#93c5fd)]">
                  <div className="text-6xl mb-2 inline-block bg-yellow-400 rounded-full p-2 text-white">
                    {getIcon(objeto.tipo)}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mt-3">
                    {objeto.nombre}
                  </h3>
                </div>

                <div className="p-6">
                  <p className="text-gray-600 text-sm mb-4 h-12">
                    {objeto.descripcion}
                  </p>

                  <div className="space-y-2 mb-4 text-sm">
                    {objeto.cura && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Restaura:</span>
                        <span className="font-bold text-green-600">
                          +{objeto.cura} HP
                        </span>
                      </div>
                    )}
                    {objeto.ratio && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ratio Captura:</span>
                        <span className="font-bold text-blue-600">
                          {objeto.ratio}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-2xl font-bold text-yellow-600 flex items-center gap-2">
                        <FiDollarSign className="w-5 h-5" /> {objeto.precio}
                      </span>
                      <span className="text-xs text-gray-500">Pokédolares</span>
                    </div>

                    <button
                      onClick={() => setSelectedObjeto(objeto)}
                      className="w-full bg-red-600 text-white font-bold py-3 rounded-full hover:bg-red-700 transition"
                    >
                      Comprar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal de Compra */}
        {selectedObjeto && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Comprar {selectedObjeto.nombre}
              </h2>

              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-2">
                  Cantidad
                </label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={cantidad}
                  onChange={(e) => setCantidad(parseInt(e.target.value) || 1)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Precio unitario:</span>
                  <span className="font-bold">
                    <FiDollarSign className="inline w-4 h-4 mr-1" />{" "}
                    {selectedObjeto.precio}
                  </span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Cantidad:</span>
                  <span className="font-bold">×{cantidad}</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-bold text-lg">Total:</span>
                  <span className="font-bold text-xl text-yellow-600 flex items-center gap-2">
                    <FiDollarSign className="w-5 h-5" />{" "}
                    {selectedObjeto.precio * cantidad}
                  </span>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setSelectedObjeto(null);
                    setCantidad(1);
                  }}
                  className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleBuy}
                  disabled={
                    buying ||
                    !entrenador ||
                    selectedObjeto.precio * cantidad > entrenador.pokedolares
                  }
                  className="flex-1 bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                >
                  {buying ? "Comprando..." : "Confirmar"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
