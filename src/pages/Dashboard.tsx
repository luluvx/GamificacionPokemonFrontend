import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import pokemonService from '../services/pokemonService';
import type { PokemonEntrenador } from '../types';

export function Dashboard() {
  const { entrenador } = useAuth();
  const [pokemon, setPokemon] = useState<PokemonEntrenador[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (entrenador) {
      loadPokemon();
    }
  }, [entrenador]);

  const loadPokemon = async () => {
    if (!entrenador) return;
    
    try {
      const { pokemon: pokemonList } = await pokemonService.getPokemonEntrenador(entrenador.id);
      setPokemon(pokemonList);
    } catch (error) {
      console.error('Error al cargar Pokemon:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        {/* Welcome Header */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            ¡Bienvenido, {entrenador?.nombre}!
          </h1>
          <p className="text-gray-600 text-lg">
            ¿Listo para tu próxima aventura?
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl shadow-lg p-6 text-white">
            <div className="text-2xl font-bold">{entrenador?.pokedolares || 0}</div>
            <div className="text-yellow-100">Pokédolares</div>
          </div>

          <div className="bg-gradient-to-br from-red-400 to-red-600 rounded-xl shadow-lg p-6 text-white">
            <div className="text-2xl font-bold">{pokemon.length} / 10</div>
            <div className="text-red-100">Pokemon Capturados</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Acciones Rápidas</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/explore"
              className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-xl p-6 text-center hover:scale-105 transition-transform"
            >
              <div className="font-bold text-lg">Explorar</div>
              <div className="text-sm text-blue-100">Encuentra Pokemon salvajes</div>
            </Link>

            <Link
              to="/my-pokemon"
              className="bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-xl p-6 text-center hover:scale-105 transition-transform"
            >
              <div className="font-bold text-lg">Mis Pokemon</div>
              <div className="text-sm text-purple-100">Ver tu equipo</div>
            </Link>

            <Link
              to="/shop"
              className="bg-gradient-to-br from-orange-500 to-orange-700 text-white rounded-xl p-6 text-center hover:scale-105 transition-transform"
            >
              <div className="font-bold text-lg">Tienda</div>
              <div className="text-sm text-orange-100">Comprar objetos</div>
            </Link>

            <Link
              to="/inventory"
              className="bg-gradient-to-br from-green-500 to-green-700 text-white rounded-xl p-6 text-center hover:scale-105 transition-transform"
            >
              <div className="font-bold text-lg">Mochila</div>
              <div className="text-sm text-green-100">Ver inventario</div>
            </Link>
          </div>
        </div>

        {/* Recent Pokemon */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Tu Equipo</h2>
          
          {loading ? (
            <div className="text-center text-gray-600 py-8">Cargando...</div>
          ) : pokemon.length === 0 ? (
            <div className="text-center text-gray-600 py-8">
              <p className="mb-4">¡Aún no tienes Pokemon!</p>
              <Link
                to="/explore"
                className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
              >
                Comienza a Explorar
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {pokemon.slice(0, 5).map((p) => {
                const imageUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.idPokedex}.png`;
                return (
                  <div key={p.id} className="bg-gray-50 rounded-lg p-3 text-center">
                    <img src={imageUrl} alt={p.apodo} className="w-20 h-20 mx-auto" />
                    <div className="font-semibold text-sm mt-2">{p.apodo}</div>
                    <div className="text-xs text-gray-500">HP: {p.hpActual}/{p.hpMax}</div>
                  </div>
                );
              })}
            </div>
          )}
          
          {pokemon.length > 5 && (
            <div className="text-center mt-6">
              <Link
                to="/my-pokemon"
                className="text-blue-600 font-semibold hover:underline"
              >
                Ver todos →
              </Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
