export interface TipoVehiculo {
  id: number
  nombre: string
  tarifa_por_minuto: number
  tiempo_cortesia_minutos: number
}

export interface RegistroExitoso {
  success: boolean
  id: number
  message: string
  placa: string
  hora_entrada: string
  tipo_nombre: string
}

export interface CobroExitoso {
  success: boolean
  placa: string
  minutos: number
  total: number
  hora_entrada: string
  hora_salida: string
  message: string
}

export interface ReporteTotal {
  total: number | null
}

export interface ReporteDiario {
  fecha: string
  total: number
}

export interface ConteoVehiculos {
  conteo: number
}

export interface RegistroCompleto {
  id: number
  placa: string
  tipo_nombre: string
  hora_entrada: string
  hora_salida: string | null
  total_pagado: number | null
  estado: string
}

export interface ConfiguracionItem {
  key: string
  value: string
}

export interface Usuario {
  id: number
  username: string
  password?: string // Optional for frontend to not see it
  role: 'ADMIN' | 'OPERATOR'
  nombre: string
}

export interface LoginResponse {
  success: boolean
  user?: Usuario
  message?: string
}

export interface Turno {
  id: number
  usuario_id: number
  fecha_inicio: string
  fecha_fin: string | null
  total_recaudado: number
  estado: 'ABIERTO' | 'CERRADO'
}

export interface PlacaActiva {
  placa: string
  tipo_nombre: string
  hora_entrada: string
}

export interface HistorialVehiculo {
  registros: RegistroCompleto[]
  totalVisitas: number
  tiempoPromedioMinutos: number
  totalPagado: number
}

export interface CostoActualResponse {
  placa: string
  tipoNombre: string
  horaEntrada: string
  minutosTranscurridos: number
  tarifaPorMinuto: number
  costoActual: number
}

export interface BackupInfo {
  filename: string
  filepath: string
  fecha: string
  tamano: number
}

export interface AuditoriaLog {
  id: number
  fecha: string
  usuario_id: number | null
  username?: string
  accion: string
  detalles: string
}

export interface BackupConfig {
  enabled: boolean
  frequency: 'daily' | 'weekly'
  lastBackup: string | null
  maxBackups: number
}

export interface TarifaEspecial {
  id?: number
  tipo_vehiculo_id: number
  nombre: string
  dia_semana: number | null
  hora_inicio: string | null
  hora_fin: string | null
  multiplicador: number
  activo: boolean
}

export interface CalculoDetallado {
  minutosTotal: number
  minutosCortesia: number
  minutosAplicar: number
  tarifaBase: number
  tarifaEspecialAplicada: string | null
  multiplicador: number
  subtotal: number
  descuentoPorcentaje: number
  descuentoMonto: number
  total: number
}

export interface EstadoOcupacion {
  vehiculosDentro: number
  capacidadMaxima: number
  espaciosDisponibles: number
  porcentajeOcupacion: number
  estado: 'disponible' | 'casi_lleno' | 'lleno'
}

export interface EstadisticasAvanzadas {
  tiempoPromedioEstadia: number
  ingresoPromedioPorVehiculo: number
  tasaOcupacionPromedio: number
  horasPico: { hora: string; cantidad: number }[]
  distribucionTipoVehiculo: { tipo: string; cantidad: number; porcentaje: number }[]
  tendenciaSemanal: { dia: string; ingresos: number; vehiculos: number }[]
  comparativasMensuales: { mes: string; ingresos: number }[]
}
