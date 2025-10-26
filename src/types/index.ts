
export interface Entrenador {
  id: number;
  nombre: string;
  sexo: string;
  pokedolares: number;
  correo?: string;
}

export interface AuthResponse {
  entrenador: Entrenador;
  accessToken: string;
  refreshToken: string;
}

export interface PokemonType {
  id: number;
  name: string;
}

export interface Move {
  id: number;
  name: string;
  power: number | null;
  type: PokemonType | string;
  description?: string;
}

export interface MovimientosDisponibles {
  pokedexId: number;
  count: number;
  moves: Move[];
}

export interface PokemonEntrenador {
  id: number;
  idPokedex: number;
  apodo: string;
  hpMax: number;
  hpActual: number;
  attack: number;
  types: PokemonType[];
  capture_rate?: number;
  moves: Move[];
}

export interface PokemonSalvaje {
  id: number;
  name: string;
  hp: number;
  attack: number;
  types: PokemonType[];
  capture_rate: number;
  moves: Move[];
}

export interface PokemonInicial {
  id: number;
  nombre: string;
  hp: number;
  ataque: number;
  tipos: string[];
}

export interface Objeto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  tipo: 'pokebola' | 'cura' | 'otro';
  cura?: number;
  ratio?: number;
}

export interface EntrenadorObjeto {
  id: number;
  entrenadorId: number;
  objetoId: number;
  cantidad: number;
  objeto: Objeto;
}

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface RegisterRequest {
  nombre: string;
  correo: string;
  password: string;
  sexo: string;
  apodo: string;
  idPokedex: number;
  movimientos?: number[];
}

export interface AtraparPokemonRequest {
  entrenadorId: number;
  apodo: string;
  vidaMax: number;
  ataque: number;
  idPokedex: number;
  movimientos?: number[];
}

export interface UsarObjetoRequest {
  entrenadorId: number;
  objetoId: number;
}

export interface ComprarObjetoRequest {
  entrenadorId: number;
  objetoId: number;
  cantidad: number;
}
