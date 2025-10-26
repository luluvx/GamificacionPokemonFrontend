import { getTypeEffectiveness } from '../services/typeService';
import type { Move, PokemonType } from '../types';

export interface BattlePokemon {
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  types: PokemonType[];
  moves: Move[];
}

export interface BattleLog {
  message: string;
  type: 'info' | 'damage' | 'effectiveness' | 'victory' | 'defeat';
}

/**
 * Calcula el daño de un ataque
 */
export function calculateDamage(
  attacker: BattlePokemon,
  defender: BattlePokemon,
  move: Move
): { damage: number; effectiveness: number } {
  // Si el movimiento no tiene poder, no hace daño
  if (!move.power) {
    return { damage: 0, effectiveness: 1 };
  }

  // Calcular efectividad de tipo
  const moveTypeName = typeof move.type === 'string' ? move.type : move.type.name;
  const defenderTypes = defender.types.map(t => typeof t === 'string' ? t : t.name);
  const effectiveness = getTypeEffectiveness(moveTypeName, defenderTypes);

  // Fórmula simplificada de daño
  const baseDamage = (attacker.attack * move.power) / 50;
  const damage = Math.floor(baseDamage * effectiveness);

  return { damage, effectiveness };
}

/**
 * Intenta capturar un Pokemon salvaje
 */
export function attemptCapture(wildPokemon: BattlePokemon, captureRate: number): boolean {
  // Calcular probabilidad basada en HP restante y capture_rate
  const hpPercentage = wildPokemon.hp / wildPokemon.maxHp;
  
  // Fórmula: mientras menos HP tenga, más fácil de capturar
  const captureChance = (1 - hpPercentage) * (captureRate / 255) * 100;
  
  const randomValue = Math.random() * 100;
  
  return randomValue <= captureChance;
}

/**
 * Calcula la experiencia ganada (placeholder para futura implementación)
 */
export function calculateExperience(defeatedPokemon: BattlePokemon): number {
  return Math.floor(defeatedPokemon.maxHp * 0.5);
}

/**
 * Calcula el dinero ganado al ganar una batalla
 */
export function calculateMoneyReward(defeatedPokemon: BattlePokemon): number {
  return Math.floor(defeatedPokemon.maxHp * 0.3);
}
