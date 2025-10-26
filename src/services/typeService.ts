import axios from 'axios';

interface TypeRelations {
  double_damage_from: Array<{ name: string; url: string }>;
  double_damage_to: Array<{ name: string; url: string }>;
  half_damage_from: Array<{ name: string; url: string }>;
  half_damage_to: Array<{ name: string; url: string }>;
  no_damage_from: Array<{ name: string; url: string }>;
  no_damage_to: Array<{ name: string; url: string }>;
}

interface TypeData {
  damage_relations: TypeRelations;
}

// Cache de tipos para evitar múltiples llamadas a PokeAPI
const typeCache: Map<string, TypeRelations> = new Map();

// Lista de todos los tipos Pokemon
const POKEMON_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
];

/**
 * Obtiene las relaciones de daño de un tipo desde PokeAPI
 */
async function fetchTypeRelations(typeName: string): Promise<TypeRelations | null> {
  try {
    const response = await axios.get<TypeData>(`https://pokeapi.co/api/v2/type/${typeName}`);
    return response.data.damage_relations;
  } catch (error) {
    console.error(`Error al obtener tipo ${typeName}:`, error);
    return null;
  }
}

/**
 * Precarga todos los tipos Pokemon en el cache
 * Llamar al iniciar la aplicación
 */
export async function preloadTypes(): Promise<void> {
  console.log('Precargando tipos Pokemon desde PokeAPI...');
  
  const promises = POKEMON_TYPES.map(async (type) => {
    if (!typeCache.has(type)) {
      const relations = await fetchTypeRelations(type);
      if (relations) {
        typeCache.set(type, relations);
      }
    }
  });
  
  await Promise.all(promises);
  console.log(`✓ ${typeCache.size} tipos precargados`);
}

/**
 * Obtiene el multiplicador de daño de attackType contra defenseType
 */
function getMultiplier(attackType: string, defenseType: string): number {
  const relations = typeCache.get(attackType.toLowerCase());
  
  if (!relations) {
    return 1; // Si no está en cache, daño normal
  }
  
  const defenseLower = defenseType.toLowerCase();
  
  // x2 - Súper efectivo
  if (relations.double_damage_to.some(t => t.name === defenseLower)) {
    return 2;
  }
  
  // x0.5 - No muy efectivo
  if (relations.half_damage_to.some(t => t.name === defenseLower)) {
    return 0.5;
  }
  
  // x0 - Sin efecto
  if (relations.no_damage_to.some(t => t.name === defenseLower)) {
    return 0;
  }
  
  // x1 - Daño normal
  return 1;
}

/**
 * Calcula la efectividad del tipo de ataque contra los tipos defensivos
 * @param attackType - Tipo del movimiento atacante
 * @param defenseTypes - Tipos del Pokemon defensor
 * @returns Multiplicador de daño (0, 0.5, 1, 2, 4)
 */
export function getTypeEffectiveness(attackType: string, defenseTypes: string[]): number {
  if (!attackType || typeof attackType !== 'string') {
    return 1;
  }

  let multiplier = 1;
  
  // Si el tipo no está en cache, intenta cargarlo
  const normalizedAttackType = attackType.toLowerCase();
  if (!typeCache.has(normalizedAttackType)) {
    console.warn(`Tipo ${attackType} no está en cache, usando multiplicador 1x`);
    return 1;
  }
  
  // Calcular multiplicador contra cada tipo defensor
  defenseTypes.forEach(defenseType => {
    if (!defenseType || typeof defenseType !== 'string') {
      return;
    }
    
    multiplier *= getMultiplier(normalizedAttackType, defenseType);
  });
  
  return multiplier;
}

/**
 * Obtiene el mensaje de efectividad
 */
export function getEffectivenessMessage(effectiveness: number): string {
  if (effectiveness === 0) return 'No tiene efecto...';
  if (effectiveness >= 4) return '¡Es EXTREMADAMENTE efectivo!';
  if (effectiveness >= 2) return '¡Es súper efectivo!';
  if (effectiveness <= 0.25) return 'Apenas hace efecto...';
  if (effectiveness <= 0.5) return 'No es muy efectivo...';
  return '';
}

/**
 * Verifica si los tipos están cargados
 */
export function areTypesLoaded(): boolean {
  return typeCache.size >= POKEMON_TYPES.length;
}

/**
 * Obtiene el color asociado a un tipo
 */
export function getTypeColor(type: string): string {
  if (!type || typeof type !== 'string') {
    return '#68A090';
  }

  const colors: Record<string, string> = {
    normal: '#A8A878',
    fire: '#F08030',
    water: '#6890F0',
    electric: '#F8D030',
    grass: '#78C850',
    ice: '#98D8D8',
    fighting: '#C03028',
    poison: '#A040A0',
    ground: '#E0C068',
    flying: '#A890F0',
    psychic: '#F85888',
    bug: '#A8B820',
    rock: '#B8A038',
    ghost: '#705898',
    dragon: '#7038F8',
    dark: '#705848',
    steel: '#B8B8D0',
    fairy: '#EE99AC',
  };

  return colors[type.toLowerCase()] || '#68A090';
}

export default {
  preloadTypes,
  getTypeEffectiveness,
  getEffectivenessMessage,
  areTypesLoaded,
  getTypeColor
};
