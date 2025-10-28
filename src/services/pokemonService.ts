import api from "./api";
import type {
  PokemonSalvaje,
  PokemonEntrenador,
  PokemonInicial,
  AtraparPokemonRequest,
  MovimientosDisponibles,
} from "../types";

export const pokemonService = {
  async generarSalvaje(): Promise<PokemonSalvaje> {
    const response = await api.get<PokemonSalvaje>("/pokemon/generar-salvaje");
    return response.data;
  },

  async getIniciales(): Promise<{ iniciales: PokemonInicial[] }> {
    const response = await api.get("/pokemon/iniciales");
    return response.data;
  },

  async getMovimientos(pokedexId: number): Promise<MovimientosDisponibles> {
    const response = await api.get(`/pokemon/movimientos/${pokedexId}`);
    return response.data;
  },

  async getPokemonInfo(id: number): Promise<PokemonEntrenador> {
    const response = await api.get<PokemonEntrenador>(
      `/pokemon/info-pokemon/${id}`
    );
    return response.data;
  },

  async getPokemonEntrenador(
    entrenadorId: number
  ): Promise<{ pokemon: PokemonEntrenador[] }> {
    const response = await api.get(`/pokemon/entrenador/${entrenadorId}`);
    return response.data;
  },

  async atrapar(
    data: AtraparPokemonRequest
  ): Promise<{ nuevoPokemon: PokemonEntrenador }> {
    const response = await api.post("/pokemon/atrapar", data);
    return response.data;
  },

  async liberar(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/pokemon/liberar/${id}`);
    return response.data;
  },

  async terminarCombate(id, vidaActual, entrenadorId) {
    const response = await api.post(`/pokemon/terminar-combate`, {
      id,
      vidaActual,
      entrenadorId,
    });
    return response.data;
  },
};

export default pokemonService;
