import api from './api';
import type { Objeto, EntrenadorObjeto, UsarObjetoRequest, ComprarObjetoRequest } from '../types';

export const objetoService = {
  async listarObjetos(): Promise<Objeto[]> {
    const response = await api.get<Objeto[]>('/objeto');
    return response.data;
  },

  async getMochila(entrenadorId: number): Promise<EntrenadorObjeto[]> {
    const response = await api.get<EntrenadorObjeto[]>(`/objeto/mochila/${entrenadorId}`);
    return response.data;
  },

  async usarObjeto(data: UsarObjetoRequest): Promise<{ msg: string; objetoEntrenador: EntrenadorObjeto }> {
    const response = await api.post('/objeto/usar-objeto', data);
    return response.data;
  },

  async comprarObjeto(data: ComprarObjetoRequest): Promise<{ msg: string; objeto: Objeto; cantidad: number }> {
    const response = await api.post('/objeto/comprar-objeto', data);
    return response.data;
  },
};

export default objetoService;
