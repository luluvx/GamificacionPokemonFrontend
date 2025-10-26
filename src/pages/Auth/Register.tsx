import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import pokemonService from '../../services/pokemonService';
import authService from '../../services/authService';
import type { PokemonInicial, Move } from '../../types';
import { TypeBadge } from '../../components/TypeBadge';

export function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: datos personales, 2: Seleccion Pokemon, 3: Seleccion movimientos
  const [starters, setStarters] = useState<PokemonInicial[]>([]);
  const [selectedStarter, setSelectedStarter] = useState<PokemonInicial | null>(null);
  const [availableMoves, setAvailableMoves] = useState<Move[]>([]);
  const [selectedMoves, setSelectedMoves] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    password: '',
    sexo: 'masculino',
    apodo: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (step === 2) {
      loadStarters();
    } else if (step === 3 && selectedStarter) {
      loadMoves();
    }
  }, [step, selectedStarter]);

  const loadStarters = async () => {
    try {
      const { iniciales } = await pokemonService.getIniciales();
      setStarters(iniciales);
    } catch (err) {
      setError('Error al cargar los Pokemon iniciales');
    }
  };

  const loadMoves = async () => {
    if (!selectedStarter) return;
    try {
      setLoading(true);
      const { moves } = await pokemonService.getMovimientos(selectedStarter.id);
      setAvailableMoves(moves);
      setError('');
    } catch (err) {
      setError('Error al cargar los movimientos');
    } finally {
      setLoading(false);
    }
  };

  const toggleMove = (moveId: number) => {
    if (selectedMoves.includes(moveId)) {
      setSelectedMoves(selectedMoves.filter(id => id !== moveId));
    } else if (selectedMoves.length < 4) {
      setSelectedMoves([...selectedMoves, moveId]);
    }
  };

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handleStep2Submit = () => {
    if (!selectedStarter) {
      setError('Debes seleccionar un Pokemon inicial');
      return;
    }
    setStep(3);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedStarter) {
      setError('Debes seleccionar un Pokemon inicial');
      return;
    }

    if (selectedMoves.length === 0) {
      setError('Debes seleccionar al menos 1 movimiento (máximo 4)');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await authService.register({
        ...formData,
        idPokedex: selectedStarter.id,
        movimientos: selectedMoves,
      });
      
      // Después de registrarse, redirigir al login
      navigate('/login', { 
        state: { message: '¡Cuenta creada! Ahora puedes iniciar sesión' }
      });
    } catch (err: any) {
      setError(err.response?.data?.msg || 'Error al crear la cuenta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600 flex items-center justify-center px-4 py-8">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-2">Pokemon Game</h1>
          <p className="text-blue-100">¡Comienza tu aventura!</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Step 1: Datos personales */}
          {step === 1 && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                Crear Cuenta
              </h2>

              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  {error}
                </div>
              )}

              <form onSubmit={handleStep1Submit} className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Nombre de Entrenador
                  </label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={formData.correo}
                    onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-2">
                    Sexo
                  </label>
                  <select
                    value={formData.sexo}
                    onChange={(e) => setFormData({ ...formData, sexo: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="masculino">Masculino</option>
                    <option value="femenino">Femenino</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition"
                >
                  Siguiente
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-gray-600">
                  ¿Ya tienes cuenta?{' '}
                  <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                    Inicia sesión
                  </Link>
                </p>
              </div>
            </>
          )}

          {/* Step 2: Seleccion de Pokemon */}
          {step === 2 && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
                Elige tu Pokemon Inicial
              </h2>
              <p className="text-gray-600 text-center mb-6">
                Este será tu compañero en tu aventura
              </p>

              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {starters.map((starter) => {
                  const imageUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${starter.id}.png`;
                  
                  return (
                    <div
                      key={starter.id}
                      onClick={() => setSelectedStarter(starter)}
                      className={`border-4 rounded-xl p-4 cursor-pointer transition-all ${
                        selectedStarter?.id === starter.id
                          ? 'border-blue-500 bg-blue-50 scale-105'
                          : 'border-gray-300 hover:border-blue-300'
                      }`}
                    >
                      <img
                        src={imageUrl}
                        alt={starter.nombre}
                        className="w-full h-40 object-contain mb-3"
                      />
                      <h3 className="text-xl font-bold text-center mb-2">
                        {starter.nombre}
                      </h3>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div>HP: {starter.hp}</div>
                        <div>ATK: {starter.ataque}</div>
                      </div>
                      <div className="flex gap-1 mt-2 flex-wrap justify-center">
                        {starter.tipos.map((tipo, idx) => (
                          <TypeBadge key={idx} type={tipo} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedStarter && (
                <div className="mb-4">
                  <label className="block text-gray-700 font-semibold mb-2">
                    Apodo para tu {selectedStarter.nombre}
                  </label>
                  <input
                    type="text"
                    value={formData.apodo}
                    onChange={(e) => setFormData({ ...formData, apodo: e.target.value })}
                    placeholder={selectedStarter.nombre}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600 transition"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleStep2Submit}
                  disabled={!selectedStarter || !formData.apodo}
                  className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
                >
                  Siguiente
                </button>
              </div>
            </>
          )}

          {/* Step 3: Seleccion de Movimientos */}
          {step === 3 && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">
                Elige los Movimientos
              </h2>
              <p className="text-gray-600 text-center mb-6">
                Selecciona hasta 4 movimientos para {formData.apodo || selectedStarter?.nombre}
              </p>

              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
                  <p className="mt-4 text-gray-600">Cargando movimientos...</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6 max-h-96 overflow-y-auto">
                    {availableMoves.map((move) => {
                      const isSelected = selectedMoves.includes(move.id);
                      
                      return (
                        <div
                          key={move.id}
                          onClick={() => toggleMove(move.id)}
                          className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-green-500 bg-green-50'
                              : 'border-gray-300 hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-bold text-lg">{move.name}</h3>
                              <div className="text-sm text-gray-600 mt-1">
                                Poder: {move.power || '-'}
                              </div>
                              <div className="mt-2">
                                <TypeBadge type={move.type} />
                              </div>
                              {move.description && (
                                <p className="text-xs text-gray-500 mt-2">{move.description}</p>
                              )}
                            </div>
                            <div className="ml-3">
                              {isSelected && (
                                <div className="bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                                  OK
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mb-4 text-center text-sm text-gray-600">
                    {selectedMoves.length}/4 movimientos seleccionados
                  </div>

                  <form onSubmit={handleFinalSubmit}>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="flex-1 bg-gray-500 text-white font-bold py-3 rounded-lg hover:bg-gray-600 transition"
                      >
                        Volver
                      </button>
                      <button
                        type="submit"
                        disabled={loading || selectedMoves.length === 0}
                        className="flex-1 bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 transition disabled:bg-gray-400"
                      >
                        {loading ? 'Creando...' : 'Comenzar Aventura'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
