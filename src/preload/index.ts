/* eslint-disable prettier/prettier */
import { contextBridge, ipcRenderer } from 'electron'

const api = {
  login: (credentials) => ipcRenderer.invoke('login', credentials),
  getUsers: () => ipcRenderer.invoke('get-users'),
  createUser: (user) => ipcRenderer.invoke('create-user', user),
  updateUser: (user) => ipcRenderer.invoke('update-user', user),
  deleteUser: (id) => ipcRenderer.invoke('delete-user', id),
  getTiposVehiculo: () => ipcRenderer.invoke('get-tipos-vehiculo'),

  registrarVehiculo: (datos: { placa: string; tipoId: number; tipoNombre: string; usuarioId?: number }) =>
    ipcRenderer.invoke('registrar-vehiculo', datos),

  registrarSalida: (datos: {
    placa: string
    metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'
    descuento?: { tipo: 'PORCENTAJE' | 'MONTO_FIJO' | 'GRATIS'; valor: number; motivo: string }
    usuarioId?: number
  }) => ipcRenderer.invoke('registrar-salida', datos),

  getReporteDiario: () => ipcRenderer.invoke('get-reporte-diario'),

  getReporteMensual: () => ipcRenderer.invoke('get-reporte-mensual'),

  getVehiculosDentro: () => ipcRenderer.invoke('get-vehiculos-dentro'),

  getReporteSemanal: () => ipcRenderer.invoke('get-reporte-semanal'),

  getTodosRegistros: (fInicio?: string, fFin?: string) => ipcRenderer.invoke('get-todos-registros', fInicio, fFin),

  exportarExcel: (registros) => ipcRenderer.invoke('exportar-excel', registros),

  exportarPDF: (registros) => ipcRenderer.invoke('exportar-pdf', registros),

  imprimirRecibo: () => ipcRenderer.invoke('imprimir-recibo'),

  onImpresionFinalizada: (callback) => ipcRenderer.on('impresion-finalizada', () => callback()),

  getConfiguracion: () => ipcRenderer.invoke('get-configuracion'),

  updateConfiguracion: (item) => ipcRenderer.invoke('update-configuracion', item),

  createTipoVehiculo: (data) => ipcRenderer.invoke('create-tipo-vehiculo', data),

  updateTipoVehiculo: (data) => ipcRenderer.invoke('update-tipo-vehiculo', data),

  deleteTipoVehiculo: (id) => ipcRenderer.invoke('delete-tipo-vehiculo', id),

  abrirTurno: (usuarioId) => ipcRenderer.invoke('abrir-turno', usuarioId),
  cerrarTurno: (data) => ipcRenderer.invoke('cerrar-turno', data),
  getTurnoActual: (usuarioId) => ipcRenderer.invoke('get-turno-actual', usuarioId),

  // Vehicle Search
  getPlacasActivas: () => ipcRenderer.invoke('get-placas-activas'),
  getHistorialVehiculo: (placa: string) => ipcRenderer.invoke('get-historial-vehiculo', placa),
  calcularCostoActual: (placa: string) => ipcRenderer.invoke('calcular-costo-actual', placa),

  // Backup Management
  crearBackup: () => ipcRenderer.invoke('crear-backup'),
  listarBackups: () => ipcRenderer.invoke('listar-backups'),
  restaurarBackup: (filepath: string) => ipcRenderer.invoke('restaurar-backup', filepath),
  eliminarBackup: (filepath: string) => ipcRenderer.invoke('eliminar-backup', filepath),
  exportarBackup: (filepath: string) => ipcRenderer.invoke('exportar-backup', filepath),
  getConfigBackup: () => ipcRenderer.invoke('get-config-backup'),
  setConfigBackup: (config: any) => ipcRenderer.invoke('set-config-backup', config),

  // Special Rates Management
  getTarifasEspeciales: () => ipcRenderer.invoke('get-tarifas-especiales'),
  createTarifaEspecial: (tarifa: any) => ipcRenderer.invoke('create-tarifa-especial', tarifa),
  updateTarifaEspecial: (tarifa: any) => ipcRenderer.invoke('update-tarifa-especial', tarifa),
  deleteTarifaEspecial: (id: number) => ipcRenderer.invoke('delete-tarifa-especial', id),
  toggleTarifaEspecial: (id: number, activo: boolean) => ipcRenderer.invoke('toggle-tarifa-especial', id, activo),

  // Capacity Control
  getEstadoOcupacion: () => ipcRenderer.invoke('get-estado-ocupacion'),

  // Print enhancements
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  printDirect: (content: string, printerName: string) => ipcRenderer.invoke('print-direct', { content, printerName }),
  uploadLogo: (base64Data: string, fileName: string) => ipcRenderer.invoke('upload-logo', base64Data, fileName),
  deleteLogo: (logoPath: string) => ipcRenderer.invoke('delete-logo', logoPath),

  // Advanced Reports
  getReporteOperador: (fechaInicio: string, fechaFin: string) => ipcRenderer.invoke('get-reporte-operador', fechaInicio, fechaFin),
  getActividadHoras: (fechaInicio: string, fechaFin: string) => ipcRenderer.invoke('get-actividad-horas', fechaInicio, fechaFin),
  getVehiculosFrecuentes: () => ipcRenderer.invoke('get-vehiculos-frecuentes'),
  getComparativoMensual: () => ipcRenderer.invoke('get-comparativo-mensual'),
  getAdvancedStats: () => ipcRenderer.invoke('get-advanced-stats'),

  // Sales Reports
  getVentasDiarias: (fecha: string) => ipcRenderer.invoke('get-ventas-diarias', fecha),
  getVentasMensuales: (año: number, mes: number) => ipcRenderer.invoke('get-ventas-mensuales', año, mes),
  exportarVentasExcel: (datos: any, tipo: string, fecha: string) => ipcRenderer.invoke('exportar-ventas-excel', datos, tipo, fecha),
  exportarVentasPDF: (datos: any, tipo: string, fecha: string) => ipcRenderer.invoke('exportar-ventas-pdf', datos, tipo, fecha),

  // Auditoría
  getAuditoria: (filtros?: { fechaInicio?: string; fechaFin?: string; usuarioId?: number }) =>
    ipcRenderer.invoke('get-auditoria', filtros),

  // Native Notifications
  showNativeNotification: (title: string, body: string, urgency?: 'normal' | 'critical' | 'low') =>
    ipcRenderer.invoke('show-native-notification', { title, body, urgency })
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error(error)
}
