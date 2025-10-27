import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import objetoService from "../services/objetoService";
import type { EntrenadorObjeto } from "../types";
import { GiBackpack, GiHealthPotion } from "react-icons/gi";
import { FaBullseye, FaBoxOpen } from "react-icons/fa";

export function Inventory() {
  const { entrenador } = useAuth();
  const [mochila, setMochila] = useState<EntrenadorObjeto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMochila();
  }, [entrenador]);

  const loadMochila = async () => {
    if (!entrenador) return;

    try {
      const items = await objetoService.getMochila(entrenador.id);
      setMochila(items);
    } catch (error) {
      console.error("Error al cargar mochila:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUse = async (item: EntrenadorObjeto) => {
    if (!entrenador) return;

    try {
      await objetoService.usarObjeto({
        entrenadorId: entrenador.id,
        objetoId: item.objetoId,
      });

      await loadMochila();
      alert(`Usaste ${item.objeto.nombre}`);
    } catch (error: any) {
      alert(error.response?.data?.error || "Error al usar objeto");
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
            <GiBackpack className="w-8 h-8" />
            Mi Mochila
          </h1>
          <p className="text-gray-600">Objetos que tienes disponibles</p>
        </div>

        {loading ? (
          <div className="text-center text-white text-xl py-12">
            Cargando...
          </div>
        ) : mochila.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="mb-4">
              <GiBackpack className="w-16 h-16 mx-auto text-gray-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Tu mochila está vacía
            </h2>
            <p className="text-gray-600">
              Visita la tienda para comprar objetos
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mochila.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-gray-200"
              >
                <div className="p-6 text-center bg-[linear-gradient(180deg,#fef3c7,#fde68a)]">
                  <div className="text-6xl mb-2 inline-block bg-red-600 rounded-full p-2 text-white">
                    {getIcon(item.objeto.tipo)}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mt-3">
                    {item.objeto.nombre}
                  </h3>
                </div>

                <div className="p-6">
                  <p className="text-gray-600 text-sm mb-4">
                    {item.objeto.descripcion}
                  </p>

                  <div className="space-y-2 mb-4 text-sm">
                    {item.objeto.cura && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Restaura:</span>
                        <span className="font-bold text-green-600">
                          +{item.objeto.cura} HP
                        </span>
                      </div>
                    )}
                    {item.objeto.ratio && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ratio Captura:</span>
                        <span className="font-bold text-blue-600">
                          {item.objeto.ratio}%
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-gray-600">Cantidad:</span>
                      <span className="font-bold text-purple-600">
                        ×{item.cantidad}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleUse(item)}
                    className="w-full bg-red-600 text-white font-bold py-3 rounded-full hover:bg-red-700 transition"
                  >
                    Usar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
