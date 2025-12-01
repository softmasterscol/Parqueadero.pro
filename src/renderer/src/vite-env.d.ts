/* eslint-disable prettier/prettier */
/// <reference types="vite/client" />

import {
  TipoVehiculo,
  RegistroExitoso,
  CobroExitoso,
  ReporteTotal,
  ReporteDiario,
  ConteoVehiculos,
  RegistroCompleto,
  ConfiguracionItem,
  LoginResponse,
  Usuario,
  Turno,
  PlacaActiva,
  HistorialVehiculo,
  CostoActualResponse,
  BackupInfo,
  BackupConfig,
  TarifaEspecial,
  TarifaEspecial,
  EstadoOcupacion,
  EstadisticasAvanzadas
} from '../../shared/types'

declare global {
  interface Window {
    api: {
      // ... (existing methods)
      getAdvancedStats: () => Promise<EstadisticasAvanzadas>
      login: (credentials: { username: string; password: string }) => Promise<LoginResponse>
      getUsers: () => Promise<Usuario[]>
      createUser: (user: any) => Promise<any>
      updateUser: (user: any) => Promise<any>
      deleteUser: (id: number) => Promise<any>
      getTiposVehiculo: () => Promise<TipoVehiculo[]>
      registrarVehiculo: (datos: {
        placa: string
        tipoId: number
        tipoNombre: string
        usuarioId?: number
      }) => Promise<RegistroExitoso>
      registrarSalida: (datos: { 
        placa: string
        descuentoPorcentaje?: number
        motivoDescuento?: string | null
        usuarioId?: number
      }) => Promise<CobroExitoso>
      getReporteDiario: () => Promise<ReporteTotal>
      getReporteMensual: () => Promise<ReporteTotal>
      getVehiculosDentro: () => Promise<ConteoVehiculos>
      getReporteSemanal: () => Promise<ReporteDiario[]>
      getTodosRegistros: (fInicio?: string, fFin?: string) => Promise<RegistroCompleto[]>
      exportarExcel: (
        registros: RegistroCompleto[]
      ) => Promise<{ success: boolean; message: string; filePath: string }>
      exportarPDF: (
        registros: RegistroCompleto[]
      ) => Promise<{ success: boolean; message: string; filePath: string }>
      imprimirRecibo: () => void
      onImpresionFinalizada: (callback: () => void) => void

      getConfiguracion: () => Promise<ConfiguracionItem[]>
      updateConfiguracion: (item: ConfiguracionItem) => Promise<{ success: boolean }>
      createTipoVehiculo: (data: {
        nombre: string
        tarifa_por_minuto: number
      }) => Promise<{ success: boolean; id: number }>
      updateTipoVehiculo: (data: TipoVehiculo) => Promise<{ success: boolean }>
      deleteTipoVehiculo: (id: number) => Promise<{ success: boolean; message: string }>
      abrirTurno: (usuarioId: number) => Promise<{ success: boolean; id?: number; message?: string }>
      cerrarTurno: (data: {
        usuarioId: number
        turnoId: number
      }) => Promise<{ success: boolean; total?: number; fechaInicio?: string; fechaFin?: string; message?: string }>
      getTurnoActual: (usuarioId: number) => Promise<Turno | null>

      // Vehicle Search
      getPlacasActivas: () => Promise<PlacaActiva[]>
      getHistorialVehiculo: (placa: string) => Promise<HistorialVehiculo>
      calcularCostoActual: (placa: string) => Promise<CostoActualResponse>

      // Backup Management
      crearBackup: () => Promise<{ success: boolean; filepath: string; message?: string }>
      listarBackups: () => Promise<BackupInfo[]>
      restaurarBackup: (filepath: string) => Promise<{ success: boolean; message?: string }>
      eliminarBackup: (filepath: string) => Promise<{ success: boolean; message?: string }>
      exportarBackup: (filepath: string) => Promise<{ success: boolean; newPath?: string; message?: string }>
      getConfigBackup: () => Promise<BackupConfig>
      setConfigBackup: (config: BackupConfig) => Promise<{ success: boolean; message?: string }>

      // Special Rates Management
      getTarifasEspeciales: () => Promise<TarifaEspecial[]>
      createTarifaEspecial: (tarifa: Omit<TarifaEspecial, 'id'>) => Promise<{ success: boolean; id?: number }>
      updateTarifaEspecial: (tarifa: TarifaEspecial) => Promise<{ success: boolean }>
      deleteTarifaEspecial: (id: number) => Promise<{ success: boolean }>
      toggleTarifaEspecial: (id: number, activo: boolean) => Promise<{ success: boolean }>

      // Capacity Control
      getEstadoOcupacion: () => Promise<EstadoOcupacion>

      // Print enhancements
      getPrinters: () => Promise<Array<{ name: string; displayName: string; isDefault: boolean }>>
      printDirect: (content: string, printerName: string) => Promise<{ success: boolean; error?: string }>
      uploadLogo: (base64Data: string, fileName: string) => Promise<{ success: boolean; path?: string; error?: string }>
      deleteLogo: (logoPath: string) => Promise<{ success: boolean; error?: string }>

      // Advanced Reports
      getReporteOperador: (fechaInicio: string, fechaFin: string) => Promise<Array<{ operador: string; total_tickets: number; total_recaudado: number }>>
      getActividadHoras: (fechaInicio: string, fechaFin: string) => Promise<Array<{ hora: string; entradas: number; salidas: number }>>
      getVehiculosFrecuentes: () => Promise<Array<{ placa: string; visitas: number; ultima_visita: string }>>
      getComparativoMensual: () => Promise<Array<{ mes: string; total: number }>>

      // Sales Reports
      getVentasDiarias: (fecha: string) => Promise<{
        fecha: string
        registros: RegistroCompleto[]
        totalRecaudado: number
        cantidadVehiculos: number
        desglosePorTipo: Array<{ tipo: string; cantidad: number; total: number }>
      }>
      getVentasMensuales: (año: number, mes: number) => Promise<{
        año: number
        mes: number
        registros: RegistroCompleto[]
        totalRecaudado: number
        cantidadVehiculos: number
        desglosePorDia: Array<{ dia: string; cantidad: number; total: number }>
        desglosePorTipo: Array<{ tipo: string; cantidad: number; total: number }>
      }>
      exportarVentasExcel: (datos: any, tipo: string, fecha: string) => Promise<{ success: boolean; message: string; filePath: string }>
      exportarVentasPDF: (datos: any, tipo: string, fecha: string) => Promise<{ success: boolean; message: string; filePath: string }>

      // Native Notifications
      showNativeNotification: (title: string, body: string, urgency?: 'normal' | 'critical' | 'low') => Promise<{ success: boolean; error?: string }>
    }
  }
}

export {}
