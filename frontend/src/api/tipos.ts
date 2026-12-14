// Formas de los datos que envia el backend (deben coincidir con el servidor).

export type CodigoModalidad = "escritura" | "pronunciacion" | "listening";
export type Resultado = "perfecto" | "aceptable" | "incorrecto";
export type Modo = "escrito" | "oral" | "mixto";

export interface Usuario {
  id: number;
  nombreUsuario: string;
}

export interface NivelCatalogo {
  codigo: string;
  nombre: string;
  total: number;
  dominados: Partial<Record<CodigoModalidad, number>>;
}

export interface Categoria {
  codigo: string;
  nombre: string;
  descripcion: string;
  icono: string;
  disponible: boolean;
  modalidades: CodigoModalidad[];
  niveles: NivelCatalogo[];
}

export interface Ejercicio {
  itemId: number;
  modalidad: CodigoModalidad;
  imagen: string | null;
  emoji: string | null;
  pregunta: { en: string } | null;
  enunciado: string | null;
  textoEn: string | null;
  opciones: string[] | null;
}

export interface EntradaRespuesta {
  respuesta?: string;
  transcripciones?: string[];
}

export interface ResultadoRespuesta {
  resultado: Resultado;
  mensaje: string;
  palabrasFallidas?: string[];
  respuestaCorrecta: string | null;
}

export interface Leccion {
  categoria: { codigo: string; nombre: string };
  nivel: { codigo: string; nombre: string };
  modalidad: { codigo: CodigoModalidad; nombre: string };
  ejercicios: Ejercicio[];
  dominados: number[];
}

export interface FilaRanking {
  puesto: number;
  nombre_usuario: string;
  aciertos: number;
  respondidas: number;
  terminado: boolean;
  milisegundos: number | null;
}

export interface DetalleCompetencia {
  codigo: string;
  modo: Modo;
  categoria: string;
  nivel: string;
  creador: string;
  total: number;
  miEstado: "sin-jugar" | "jugando" | "terminado";
  ranking: FilaRanking[];
}

export interface ResumenCompetencia {
  codigo: string;
  modo: Modo;
  creadaEn: string;
  categoria: string;
  nivel: string;
  creador: string;
  total: number;
  participantes: number;
  miPuesto: number | null;
  misAciertos: number | null;
  terminado: boolean | null;
}

export interface EjercicioCompetencia extends Ejercicio {
  orden: number;
}

export interface ResultadoCompetencia extends ResultadoRespuesta {
  acierto: boolean;
  respondidas: number;
  aciertos: number;
  total: number;
  terminado: boolean;
}
