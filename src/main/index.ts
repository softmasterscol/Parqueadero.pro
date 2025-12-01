/* eslint-disable prettier/prettier */
import { app, shell, BrowserWindow, ipcMain, WebContentsPrintOptions, dialog, Notification } from 'electron'
import { join } from 'path'
import icon from '../../resources/icon.png?asset'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import * as xlsx from 'xlsx'
import * as bcrypt from 'bcrypt'
import { connectToDatabase, closeDatabase } from './database'
import { getBackupScheduler } from './backup-scheduler'
import type { SqliteDatabase } from './database'
import PDFDocument from 'pdfkit-table'

import {
  TipoVehiculo,
  RegistroExitoso,
  CobroExitoso,
  ReporteTotal,
  ReporteDiario,
  ConteoVehiculos,
  RegistroCompleto,
  ConfiguracionItem,
  PlacaActiva,
  HistorialVehiculo,
  CostoActualResponse,
  TarifaEspecial,
  EstadoOcupacion
} from '../shared/types'


let db: SqliteDatabase
let mainWindow: BrowserWindow | null = null

const registrarAuditoria = (usuarioId: number | null, accion: string, detalles: string | object) => {
  if (!db) return
  const detallesStr = typeof detalles === 'object' ? JSON.stringify(detalles) : detalles
  db.run(
    "INSERT INTO Auditoria (usuario_id, accion, detalles, fecha) VALUES (?, ?, ?, datetime('now', 'localtime'))",
    [usuarioId, accion, detallesStr],
    (err) => {
      if (err) console.error('Error auditando:', err)
    }
  )
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    title: 'Softmasters Parking Pro',
    icon: icon,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // mainWindow.setMenu(null) - Reverted due to white screen issue

  mainWindow.on('ready-to-show', () => {
    if (mainWindow) mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env.NODE_ENV === 'development' && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}


// APP LIFECYCLE
// ============================

app.whenReady().then(() => {
  initializeApp()
})

async function initializeApp() {
  if (process.platform === 'win32' && typeof app !== 'undefined' && app.setAppUserModelId) {
    app.setAppUserModelId('com.softmasters.parkingpro')
  }

  try {
    db = await connectToDatabase()
    console.log('Base de datos lista para recibir peticiones.')

    if (ipcMain && ipcMain.handle) {
      ipcMain.handle('login', async (_event, { username, password }) => {
        return new Promise((resolve, reject) => {
          db.get(
            'SELECT * FROM Usuarios WHERE username = ?',
            [username],
            async (err, row: any) => {
              if (err) {
                reject(err)
                return
              }
              if (!row) {
                resolve({ success: false, message: 'Credenciales inválidas' })
                return
              }

              // Check if password is hashed or plain text (for migration compatibility)
              const isPasswordValid = row.password.startsWith('$2')
                ? await bcrypt.compare(password, row.password)
                : password === row.password

                if (isPasswordValid) {
                // If password was plain text, migrate it now
                if (!row.password.startsWith('$2')) {
                  const hashedPassword = await bcrypt.hash(password, 10)
                  db.run(
                    'UPDATE Usuarios SET password = ? WHERE id = ?',
                    [hashedPassword, row.id],
                    (updateErr) => {
                      if (updateErr) {
                        console.error('Error al migrar contraseña:', updateErr)
                      } else {
                        console.log(`Contraseña migrada para usuario ${row.username}`)
                      }
                    }
                  )
                }

                registrarAuditoria(row.id, 'LOGIN', 'Inicio de sesión exitoso')

                resolve({
                  success: true,
                  user: {
                    id: row.id,
                    username: row.username,
                    role: row.role,
                    nombre: row.nombre
                  }
                })
              } else {
                registrarAuditoria(null, 'LOGIN_FAIL', `Intento fallido: ${username}`)
                resolve({ success: false, message: 'Credenciales inválidas' })
              }
            }
          )
        })
      })

      ipcMain.handle('get-users', async () => {
        return new Promise((resolve, reject) => {
          db.all('SELECT id, username, role, nombre FROM Usuarios', (err, rows) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle('create-user', async (_event, user) => {
        try {
          const hashedPassword = await bcrypt.hash(user.password, 10)
          return new Promise((resolve, reject) => {
            const sql = 'INSERT INTO Usuarios (username, password, role, nombre) VALUES (?, ?, ?, ?)'
            db.run(sql, [user.username, hashedPassword, user.role, user.nombre], function (err) {
              if (err) reject(err)
              else {
                registrarAuditoria(null, 'CREATE_USER', `Usuario creado: ${user.username}`)
                resolve({ success: true, id: this.lastID })
              }
            })
          })
        } catch (error) {
          return Promise.reject(error)
        }
      })

      ipcMain.handle('update-user', async (_event, user) => {
        try {
          let sql = 'UPDATE Usuarios SET username = ?, role = ?, nombre = ? WHERE id = ?'
          let params: any[] = [user.username, user.role, user.nombre, user.id]

          if (user.password && user.password.trim() !== '') {
            const hashedPassword = await bcrypt.hash(user.password, 10)
            sql = 'UPDATE Usuarios SET username = ?, password = ?, role = ?, nombre = ? WHERE id = ?'
            params = [user.username, hashedPassword, user.role, user.nombre, user.id]
          }

          return new Promise((resolve, reject) => {
            db.run(sql, params, (err) => {
              if (err) reject(err)
              else {
                registrarAuditoria(null, 'UPDATE_USER', `Usuario actualizado: ${user.username}`)
                resolve({ success: true })
              }
            })
          })
        } catch (error) {
          return Promise.reject(error)
        }
      })

      ipcMain.handle('delete-user', async (_event, id) => {
        return new Promise((resolve, reject) => {
          db.run('DELETE FROM Usuarios WHERE id = ?', [id], (err) => {
            if (err) reject(err)
            else {
              registrarAuditoria(null, 'DELETE_USER', `Usuario eliminado ID: ${id}`)
              resolve({ success: true })
            }
          })
        })
      })

      ipcMain.handle('get-tipos-vehiculo', async () => {
        return new Promise<TipoVehiculo[]>((resolve, reject) => {
          db.all('SELECT * FROM TipoVehiculo', (err, rows: TipoVehiculo[]) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle(
        'registrar-vehiculo',
        async (
          _event,
          datos: { placa: string; tipoId: number; tipoNombre: string; usuarioId?: number }
        ): Promise<RegistroExitoso> => {
          const { placa, tipoId, tipoNombre, usuarioId } = datos
          const placaUpper = placa.toUpperCase()
          const horaEntradaStr = new Date().toISOString()

          return new Promise((resolve, reject) => {
            // First, check capacity
            db.get(
              'SELECT value FROM Configuracion WHERE key = ?',
              ['capacidad_maxima'],
              (err, row: any) => {
                if (err) return reject(new Error('Error al verificar capacidad'))

                const capacidadMaxima = parseInt((row?.value as string) || '999')

                // Count vehicles currently inside
                db.get(
                  "SELECT COUNT(*) as count FROM Registros WHERE estado = 'DENTRO'",
                  [],
                  (err, countRow: any) => {
                    if (err) return reject(new Error('Error al contar vehículos'))

                    const vehiculosDentro = (countRow?.count as number) || 0

                    if (vehiculosDentro >= capacidadMaxima) {
                      return reject(new Error(`Parqueadero lleno. Capacidad máxima alcanzada (${capacidadMaxima}).`))
                    }

                    // Proceed with normal registration
                    db.get(
                      "SELECT id FROM Registros WHERE placa = ? AND estado = 'DENTRO'",
                      [placaUpper],
                      (err, row) => {
                        if (err) return reject(new Error('Error al verificar el vehículo'))
                        if (row)
                          return reject(new Error('Esta placa ya se encuentra dentro del parqueadero.'))

                        const sql =
                          'INSERT INTO Registros (placa, tipo_vehiculo_id, hora_entrada) VALUES (?, ?, ?)'
                        db.run(sql, [placaUpper, tipoId, horaEntradaStr], function (err) {
                          if (err) return reject(new Error('Error al registrar el vehículo'))

                          const id = this.lastID
                          registrarAuditoria(usuarioId || null, 'INGRESO', `Placa: ${placaUpper}, Tipo: ${tipoNombre}`)
                          
                          resolve({
                            success: true,
                            id: id,
                            mensaje: `Vehículo ${placaUpper} registrado.`,
                            placa: placaUpper,
                            hora_entrada: horaEntradaStr,
                            tipo_nombre: tipoNombre
                          })
                        })
                      }
                    )
                  }
                )
              }
            )
          })
        }
      )
      interface SalidaRow {
        id: number
        hora_entrada: string
        tarifa_por_minuto: number
        tiempo_cortesia_minutos: number
        tipo_vehiculo_id: number
      }

      // Helper: Get applicable special rate for vehicle type at specified time
      const obtenerTarifaEspecial = async (
        tipoVehiculoId: number,
        fecha: Date
      ): Promise<TarifaEspecial | null> => {
        return new Promise((resolve, reject) => {
          const diaSemana = fecha.getDay()
          const hora = fecha.getHours()
          const minuto = fecha.getMinutes()
          const horaActual = `${hora.toString().padStart(2, '0')}:${minuto.toString().padStart(2, '0')}`

          const sql = `
            SELECT * FROM TarifasEspeciales
            WHERE tipo_vehiculo_id = ?
            AND activo = 1
            AND (dia_semana IS NULL OR dia_semana = ?)
            AND (hora_inicio IS NULL OR hora_inicio <= ?)
            AND (hora_fin IS NULL OR hora_fin >= ?)
            ORDER BY dia_semana DESC, id DESC
            LIMIT 1
          `

          db.get(sql, [tipoVehiculoId, diaSemana, horaActual, horaActual], (err, row: any) => {
            if (err) reject(err)
            else resolve(row || null)
          })
        })
      }

      ipcMain.handle(
        'registrar-salida',
        async (
          _event,
          datos: { 
            placa: string; 
            metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';
            descuento?: { tipo: 'PORCENTAJE' | 'MONTO_FIJO' | 'GRATIS'; valor: number; motivo: string };
            usuarioId?: number
          }
        ) => {
          const { placa, descuento, usuarioId } = datos
          const placaUpper = placa.toUpperCase()

          return new Promise<CobroExitoso>((resolve, reject) => {
            // 1. Buscar el registro activo
            db.get(
              `SELECT r.*, t.tarifa_por_minuto, t.tiempo_cortesia_minutos 
             FROM Registros r 
             JOIN TipoVehiculo t ON r.tipo_vehiculo_id = t.id 
             WHERE r.placa = ? AND r.estado = 'DENTRO'`,
              [placaUpper],
              async (err, row: any) => {
                if (err) return reject(err)
                if (!row) return reject(new Error('No hay vehículo activo con esa placa'))

                try {
                  const fechaEntrada = new Date(row.hora_entrada)
                  const fechaSalida = new Date()
                  const diffMs = fechaSalida.getTime() - fechaEntrada.getTime()
                  const minutosTotales = Math.ceil(diffMs / (1000 * 60))

                  // Get fraccion_minutos configuration
                  const fraccionConfig: { value: string } = await new Promise((resolve, reject) => {
                    db.get('SELECT value FROM Configuracion WHERE key = ?', ['fraccion_minutos'], (err, row: any) => {
                      if (err) reject(err)
                      else resolve(row || { value: '0' })
                    })
                  })
                  const fraccionMinutos = parseInt(fraccionConfig.value) || 0

                  // Calcular costo base
                  let totalPagar = 0

                  // Verificar cortesía
                  if (row.tiempo_cortesia_minutos && minutosTotales <= row.tiempo_cortesia_minutos) {
                    totalPagar = 0
                  } else {
                    // Verificar tarifas especiales
                    const tarifaEspecialRow = await obtenerTarifaEspecial(row.tipo_vehiculo_id, fechaSalida)
                    const multiplicador = tarifaEspecialRow ? tarifaEspecialRow.multiplicador : 1
                    
                    let minutosCobrar = minutosTotales
                    
                    // Aplicar redondeo por fracción
                    if (fraccionMinutos > 0) {
                      minutosCobrar = Math.ceil(minutosTotales / fraccionMinutos) * fraccionMinutos
                    }

                    totalPagar = minutosCobrar * row.tarifa_por_minuto * multiplicador
                  }

                  // Aplicar descuentos si existen
                  let descuentoMonto = 0
                  let descuentoPorcentaje = 0
                  let motivoDescuento = ''

                  if (descuento) {
                    motivoDescuento = descuento.motivo
                    if (descuento.tipo === 'GRATIS') {
                      totalPagar = 0
                      descuentoPorcentaje = 100
                    } else if (descuento.tipo === 'MONTO_FIJO') {
                      descuentoMonto = descuento.valor
                      totalPagar = Math.max(0, totalPagar - descuentoMonto)
                    } else if (descuento.tipo === 'PORCENTAJE') {
                      descuentoPorcentaje = descuento.valor
                      const montoDesc = (totalPagar * descuentoPorcentaje) / 100
                      totalPagar = totalPagar - montoDesc
                    }
                  }

                  totalPagar = Math.max(0, Math.round(totalPagar))

                  // Actualizar registro
                  const sqlUpdate = `
                  UPDATE Registros 
                  SET hora_salida = datetime('now','localtime'), 
                      total_pagado = ?, 
                      estado = 'PAGADO',
                      descuento_porcentaje = ?,
                      descuento_monto = ?,
                      motivo_descuento = ?,
                      usuario_id = ?
                  WHERE id = ?
                `

                  db.run(
                    sqlUpdate,
                    [totalPagar, descuentoPorcentaje, descuentoMonto, motivoDescuento, usuarioId, row.id],
                    function (err) {
                      if (err) reject(err)
                      else {
                        registrarAuditoria(usuarioId || null, 'SALIDA', `Placa: ${placaUpper}, Total: ${totalPagar}`)
                        resolve({
                          success: true,
                          mensaje: 'Salida registrada correctamente',
                          total_pagado: totalPagar,
                          hora_entrada: row.hora_entrada,
                          hora_salida: fechaSalida.toISOString(),
                          tiempo_total_minutos: minutosTotales,
                          placa: row.placa
                        })
                      }
                    }
                  )
                } catch (error) {
                  reject(error)
                }
              }
            )
          })
        }
      )

      ipcMain.handle('get-reporte-diario', async () => {
        return new Promise<ReporteTotal>((resolve, reject) => {
          // Use ISO string comparison for today (local time converted to ISO date part)
          // Note: This assumes the app is running in the same timezone as the user cares about.
          // For a robust solution, we might want to pass the date from the client.
          // However, for now, we'll use SQLite's 'localtime' modifier on the stored ISO string if needed,
          // or better, just match the date part of the ISO string if we assume stored times are UTC.
          // Actually, the original code used DATE('now', 'localtime') which is correct if the DB has UTC times
          // and we want to match the local date.
          // But let's be more explicit and debuggable.
          
          const sql = `
          SELECT SUM(total_pagado) as total 
          FROM Registros 
          WHERE date(hora_salida, 'localtime') = date('now', 'localtime')
          AND estado = 'PAGADO'
        `
          db.get(sql, (err, row: ReporteTotal) => {
            if (err) reject(err)
            else resolve({ total: row?.total || 0 })
          })
        })
      })

      ipcMain.handle('get-reporte-mensual', async () => {
        return new Promise<ReporteTotal>((resolve, reject) => {
          const sql = `
          SELECT SUM(total_pagado) as total 
          FROM Registros 
          WHERE strftime('%Y-%m', hora_salida, 'localtime') = strftime('%Y-%m', 'now', 'localtime')
          AND estado = 'PAGADO'
        `
          db.get(sql, (err, row: ReporteTotal) => {
            if (err) reject(err)
            else resolve({ total: row?.total || 0 })
          })
        })
      })

      ipcMain.handle('get-vehiculos-dentro', async () => {
        return new Promise<ConteoVehiculos>((resolve, reject) => {
          const sql = "SELECT COUNT(id) as conteo FROM Registros WHERE estado = 'DENTRO'"
          db.get(sql, (err, row: ConteoVehiculos) => {
            if (err) reject(err)
            else resolve(row)
          })
        })
      })

      ipcMain.handle('get-reporte-semanal', async () => {
        return new Promise<ReporteDiario[]>((resolve, reject) => {
          const sql = `
          SELECT 
            date(hora_salida, 'localtime') as fecha, 
            SUM(total_pagado) as total
          FROM Registros
          WHERE date(hora_salida, 'localtime') >= date('now', 'localtime', '-7 days')
          AND estado = 'PAGADO'
          GROUP BY fecha
          ORDER BY fecha ASC
        `
          db.all(sql, (err, rows: ReporteDiario[]) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle('get-todos-registros', async (_event, fInicio?: string, fFin?: string) => {
        return new Promise<RegistroCompleto[]>((resolve, reject) => {
          let sql = `
          SELECT 
            R.id, 
            R.placa, 
            T.nombre as tipo_nombre, 
            R.hora_entrada, 
            R.hora_salida, 
            R.total_pagado, 
            R.estado
          FROM Registros R
          JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
          `
          const params: any[] = []

          if (fInicio && fFin) {
            const start = `${fInicio} 00:00:00`
            const end = `${fFin} 23:59:59`
            sql += ` WHERE R.hora_entrada >= ? AND R.hora_entrada <= ?`
            params.push(start, end)
          }

          sql += ` ORDER BY R.hora_entrada DESC`

          db.all(sql, params, (err, rows: RegistroCompleto[]) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      // --- Reportes Financieros y Estadísticas ---

      ipcMain.handle('get-reporte-operador', async (_event, fInicio: string, fFin: string) => {
        return new Promise((resolve, reject) => {
          const sql = `
            SELECT 
              U.nombre as operador,
              COUNT(R.id) as total_tickets,
              SUM(R.total_pagado) as total_recaudado
            FROM Registros R
            LEFT JOIN Usuarios U ON R.usuario_id = U.id
            WHERE R.hora_salida >= ? AND R.hora_salida <= ?
            AND R.estado = 'PAGADO'
            GROUP BY U.nombre
            ORDER BY total_recaudado DESC
          `
          const start = `${fInicio} 00:00:00`
          const end = `${fFin} 23:59:59`
          
          db.all(sql, [start, end], (err, rows) => {
            if (err) reject(err)
            else resolve(rows || [])
          })
        })
      })

      ipcMain.handle('get-actividad-horas', async (_event, fInicio: string, fFin: string) => {
        return new Promise((resolve, reject) => {
          const sql = `
            SELECT 
              strftime('%H', hora_entrada) as hora,
              COUNT(*) as entradas,
              SUM(CASE WHEN hora_salida IS NOT NULL THEN 1 ELSE 0 END) as salidas
            FROM Registros
            WHERE hora_entrada >= ? AND hora_entrada <= ?
            GROUP BY hora
            ORDER BY hora
          `
          const start = `${fInicio} 00:00:00`
          const end = `${fFin} 23:59:59`

          db.all(sql, [start, end], (err, rows) => {
            if (err) reject(err)
            else resolve(rows || [])
          })
        })
      })

      ipcMain.handle('get-vehiculos-frecuentes', async () => {
        return new Promise((resolve, reject) => {
          const sql = `
            SELECT 
              placa,
              COUNT(*) as visitas,
              MAX(hora_entrada) as ultima_visita
            FROM Registros
            GROUP BY placa
            ORDER BY visitas DESC
            LIMIT 10
          `
          db.all(sql, [], (err, rows) => {
            if (err) reject(err)
            else resolve(rows || [])
          })
        })
      })

      ipcMain.handle('get-comparativo-mensual', async () => {
        return new Promise((resolve, reject) => {
          const sql = `
            SELECT 
              strftime('%Y-%m', hora_salida) as mes,
              SUM(total_pagado) as total
            FROM Registros
            WHERE hora_salida >= date('now', '-12 months')
            AND estado = 'PAGADO'
            GROUP BY mes
            ORDER BY mes
          `
          db.all(sql, [], (err, rows) => {
            if (err) reject(err)
            else resolve(rows || [])
          })
        })
      })

      // --- Reportes de Ventas Diarias y Mensuales ---
      ipcMain.handle('get-ventas-diarias', async (_event, fecha: string) => {
        return new Promise((resolve, reject) => {
          const start = `${fecha} 00:00:00`
          const end = `${fecha} 23:59:59`

          // Get all paid records for the day
          const registrosQuery = `
            SELECT 
              R.id, 
              R.placa, 
              T.nombre as tipo_nombre, 
              R.hora_entrada, 
              R.hora_salida, 
              R.total_pagado, 
              R.estado,
              R.tipo_vehiculo_id
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.hora_salida >= ? AND R.hora_salida <= ?
            AND R.estado = 'PAGADO'
            ORDER BY R.hora_salida DESC
          `

          // Get breakdown by vehicle type
          const desgloseTipoQuery = `
            SELECT 
              T.nombre as tipo,
              COUNT(*) as cantidad,
              SUM(R.total_pagado) as total
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.hora_salida >= ? AND R.hora_salida <= ?
            AND R.estado = 'PAGADO'
            GROUP BY T.nombre
          `

          db.all(registrosQuery, [start, end], (err, registros: any[]) => {
            if (err) return reject(err)

            db.all(desgloseTipoQuery, [start, end], (err, desglose: any[]) => {
              if (err) return reject(err)

              const totalRecaudado = registros.reduce((sum, r) => sum + (r.total_pagado || 0), 0)
              const cantidadVehiculos = registros.length

              resolve({
                fecha,
                registros,
                totalRecaudado,
                cantidadVehiculos,
                desglosePorTipo: desglose || []
              })
            })
          })
        })
      })

      ipcMain.handle('get-ventas-mensuales', async (_event, año: number, mes: number) => {
        return new Promise((resolve, reject) => {
          // Format: YYYY-MM
          const mesStr = `${año}-${mes.toString().padStart(2, '0')}`
          const start = `${mesStr}-01 00:00:00`
          
          // Calculate last day of month
          const lastDay = new Date(año, mes, 0).getDate()
          const end = `${mesStr}-${lastDay} 23:59:59`

          // Get all paid records for the month
          const registrosQuery = `
            SELECT 
              R.id, 
              R.placa, 
              T.nombre as tipo_nombre, 
              R.hora_entrada, 
              R.hora_salida, 
              R.total_pagado, 
              R.estado,
              R.tipo_vehiculo_id
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.hora_salida >= ? AND R.hora_salida <= ?
            AND R.estado = 'PAGADO'
            ORDER BY R.hora_salida DESC
          `

          // Get breakdown by day
          const desgloseDiaQuery = `
            SELECT 
              date(hora_salida) as dia,
              COUNT(*) as cantidad,
              SUM(total_pagado) as total
            FROM Registros
            WHERE hora_salida >= ? AND hora_salida <= ?
            AND estado = 'PAGADO'
            GROUP BY dia
            ORDER BY dia
          `

          // Get breakdown by vehicle type
          const desgloseTipoQuery = `
            SELECT 
              T.nombre as tipo,
              COUNT(*) as cantidad,
              SUM(R.total_pagado) as total
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.hora_salida >= ? AND R.hora_salida <= ?
            AND R.estado = 'PAGADO'
            GROUP BY T.nombre
          `

          db.all(registrosQuery, [start, end], (err, registros: any[]) => {
            if (err) return reject(err)

            db.all(desgloseDiaQuery, [start, end], (err, desgloseDia: any[]) => {
              if (err) return reject(err)

              db.all(desgloseTipoQuery, [start, end], (err, desgloseTipo: any[]) => {
                if (err) return reject(err)

                const totalRecaudado = registros.reduce((sum, r) => sum + (r.total_pagado || 0), 0)
                const cantidadVehiculos = registros.length

                resolve({
                  año,
                  mes,
                  registros,
                  totalRecaudado,
                  cantidadVehiculos,
                  desglosePorDia: desgloseDia || [],
                  desglosePorTipo: desgloseTipo || []
                })
              })
            })
          })
        })
      })


      ipcMain.handle('get-advanced-stats', async () => {
        return new Promise(async (resolve, reject) => {
          try {
            // Helper for advanced stats
            const runQuery = (sql: string, params: any[] = []): Promise<any[]> => {
              return new Promise((resolve, reject) => {
                db.all(sql, params, (err, rows) => {
                  if (err) reject(err)
                  else resolve(rows)
                })
              })
            }

            // 1. Tiempo Promedio Estadía (en horas)
            const tiempoPromedioQuery = `
              SELECT AVG((julianday(hora_salida) - julianday(hora_entrada)) * 24) as promedio
              FROM Registros 
              WHERE estado = 'PAGADO' AND hora_salida IS NOT NULL
            `
            
            // 2. Ingreso Promedio por Vehículo
            const ingresoPromedioQuery = `
              SELECT AVG(total_pagado) as promedio
              FROM Registros 
              WHERE estado = 'PAGADO'
            `

            // 3. Distribución Tipo Vehículo
            const distribucionQuery = `
              SELECT T.nombre as tipo, COUNT(*) as cantidad
              FROM Registros R
              JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
              GROUP BY T.nombre
            `

            // 4. Tendencia Semanal (últimos 7 días)
            const tendenciaQuery = `
              SELECT 
                strftime('%w', hora_salida) as dia_num,
                SUM(total_pagado) as ingresos,
                COUNT(*) as vehiculos
              FROM Registros
              WHERE hora_salida >= date('now', '-7 days')
              AND estado = 'PAGADO'
              GROUP BY dia_num
            `

            // 5. Comparativas Mensuales (últimos 6 meses)
            const comparativaQuery = `
              SELECT 
                strftime('%Y-%m', hora_salida) as mes,
                SUM(total_pagado) as ingresos
              FROM Registros
              WHERE hora_salida >= date('now', '-6 months')
              AND estado = 'PAGADO'
              GROUP BY mes
              ORDER BY mes
            `

            // 6. Horas Pico (General)
            const horasPicoQuery = `
              SELECT 
                strftime('%H', hora_entrada) as hora,
                COUNT(*) as cantidad
              FROM Registros
              GROUP BY hora
              ORDER BY cantidad DESC
              LIMIT 5
            `

            // Execute all queries
            const [tiempoRow] = await runQuery(tiempoPromedioQuery)
            const [ingresoRow] = await runQuery(ingresoPromedioQuery)
            const distribucionRows = await runQuery(distribucionQuery)
            const tendenciaRows = await runQuery(tendenciaQuery)
            const comparativaRows = await runQuery(comparativaQuery)
            const horasPicoRows = await runQuery(horasPicoQuery)

            // Process Data
            const totalVehiculos = distribucionRows.reduce((acc: number, r: any) => acc + r.cantidad, 0)
            const distribucion = distribucionRows.map((r: any) => ({
              tipo: r.tipo,
              cantidad: r.cantidad,
              porcentaje: totalVehiculos > 0 ? Math.round((r.cantidad / totalVehiculos) * 100) : 0
            }))

            const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
            const tendencia = tendenciaRows.map((r: any) => ({
              dia: diasSemana[parseInt(r.dia_num)],
              ingresos: r.ingresos || 0,
              vehiculos: r.vehiculos || 0
            }))

            resolve({
              tiempoPromedioEstadia: tiempoRow?.promedio || 0,
              ingresoPromedioPorVehiculo: ingresoRow?.promedio || 0,
              tasaOcupacionPromedio: 0, // Requires capacity history, defaulting to 0 or current
              horasPico: horasPicoRows,
              distribucionTipoVehiculo: distribucion,
              tendenciaSemanal: tendencia,
              comparativasMensuales: comparativaRows
            })

          } catch (error) {
            reject(error)
          }
        })
      })

      // --- Búsqueda de Vehículos ---
      ipcMain.handle('get-placas-activas', async () => {
        return new Promise<PlacaActiva[]>((resolve, reject) => {
          const sql = `
            SELECT 
              R.placa,
              T.nombre as tipo_nombre,
              R.hora_entrada
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.estado = 'DENTRO'
            ORDER BY R.hora_entrada DESC
          `
          db.all(sql, (err, rows: PlacaActiva[]) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle('get-historial-vehiculo', async (_event, placa: string) => {
        return new Promise<HistorialVehiculo>((resolve, reject) => {
          const sql = `
            SELECT 
              R.id,
              R.placa,
              T.nombre as tipo_nombre,
              R.hora_entrada,
              R.hora_salida,
              R.total_pagado,
              R.estado
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.placa = ?
            ORDER BY R.hora_entrada DESC
          `
          db.all(sql, [placa.toUpperCase()], (err, rows: RegistroCompleto[]) => {
            if (err) {
              reject(err)
              return
            }

            const registrosPagados = rows.filter(r => r.estado === 'PAGADO' && r.hora_salida)
            const totalVisitas = rows.length
            const totalPagado = registrosPagados.reduce((sum, r) => sum + (r.total_pagado || 0), 0)
            
            let tiempoPromedioMinutos = 0
            if (registrosPagados.length > 0) {
              const tiemposMinutos = registrosPagados.map(r => {
                const entrada = new Date(r.hora_entrada)
                const salida = new Date(r.hora_salida!)
                return Math.ceil((salida.getTime() - entrada.getTime()) / 60000)
              })
              tiempoPromedioMinutos = Math.round(
                tiemposMinutos.reduce((a, b) => a + b, 0) / tiemposMinutos.length
              )
            }

            resolve({
              registros: rows,
              totalVisitas,
              tiempoPromedioMinutos,
              totalPagado
            })
          })
        })
      })

      ipcMain.handle('calcular-costo-actual', async (_event, placa: string) => {
        return new Promise<CostoActualResponse>((resolve, reject) => {
          const sql = `
            SELECT 
              R.placa,
              T.nombre as tipo_nombre,
              R.hora_entrada,
              T.tarifa_por_minuto
            FROM Registros R
            JOIN TipoVehiculo T ON R.tipo_vehiculo_id = T.id
            WHERE R.placa = ? AND R.estado = 'DENTRO'
            LIMIT 1
          `
          db.get(sql, [placa.toUpperCase()], (err, row: any) => {
            if (err) {
              reject(err)
              return
            }
            if (!row) {
              reject(new Error('Vehículo no encontrado o ya salió'))
              return
            }

            const horaEntrada = new Date(row.hora_entrada)
            const ahora = new Date()
            const minutosTranscurridos = Math.ceil((ahora.getTime() - horaEntrada.getTime()) / 60000)
            const costoActual = minutosTranscurridos * row.tarifa_por_minuto

            resolve({
              placa: row.placa,
              tipoNombre: row.tipo_nombre,
              horaEntrada: row.hora_entrada,
              minutosTranscurridos,
              tarifaPorMinuto: row.tarifa_por_minuto,
              costoActual
            })
          })
        })
      })

      // Get occupancy status
      ipcMain.handle('get-estado-ocupacion', async (): Promise<EstadoOcupacion> => {
        return new Promise((resolve, reject) => {
          // Get capacity config
          db.get('SELECT value FROM Configuracion WHERE key = ?', ['capacidad_maxima'], (err, row: any) => {
            if (err) return reject(err)

            const capacidadMaxima = parseInt((row?.value as string) || '50')

            // Count vehicles inside
            db.get(`SELECT COUNT(*) as count FROM Registros WHERE estado = 'DENTRO'`, [], (err, countRow: any) => {
              if (err) return reject(err)

              const vehiculosDentro = (countRow?.count as number) || 0
              const espaciosDisponibles = Math.max(0, capacidadMaxima - vehiculosDentro)
              const porcentajeOcupacion = Math.round((vehiculosDentro / capacidadMaxima) * 100)

              let estado: 'disponible' | 'casi_lleno' | 'lleno' = 'disponible'
              if (vehiculosDentro >= capacidadMaxima) {
                estado = 'lleno'
              } else if (porcentajeOcupacion >= 90) {
                estado = 'casi_lleno'
              }

              resolve({
                vehiculosDentro,
                capacidadMaxima,
                espaciosDisponibles,
                porcentajeOcupacion,
                estado
              })
            })
          })
        })
      })

      // --- Special Rates Management ---
      ipcMain.handle('get-tarifas-especiales', async () => {
        return new Promise<TarifaEspecial[]>((resolve, reject) => {
          db.all('SELECT * FROM TarifasEspeciales ORDER BY tipo_vehiculo_id, id DESC', [], (err, rows: any[]) => {
            if (err) reject(err)
            else resolve(rows || [])
          })
        })
      })

      ipcMain.handle('create-tarifa-especial', async (_event, tarifa: Omit<TarifaEspecial, 'id'>) => {
        return new Promise((resolve, reject) => {
          const sql = `
            INSERT INTO TarifasEspeciales 
            (tipo_vehiculo_id, nombre, dia_semana, hora_inicio, hora_fin, multiplicador, activo) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `
          db.run(
            sql,
            [
              tarifa.tipo_vehiculo_id,
              tarifa.nombre,
              tarifa.dia_semana,
              tarifa.hora_inicio,
              tarifa.hora_fin,
              tarifa.multiplicador,
              tarifa.activo ? 1 : 0
            ],
            function (err) {
              if (err) reject(err)
              else resolve({ success: true, id: this.lastID })
            }
          )
        })
      })

      ipcMain.handle('update-tarifa-especial', async (_event, tarifa: TarifaEspecial) => {
        return new Promise((resolve, reject) => {
          const sql = `
            UPDATE TarifasEspeciales 
            SET tipo_vehiculo_id = ?, 
                nombre = ?, 
                dia_semana = ?, 
                hora_inicio = ?, 
                hora_fin = ?, 
                multiplicador = ?, 
                activo = ?
            WHERE id = ?
          `
          db.run(
            sql,
            [
              tarifa.tipo_vehiculo_id,
              tarifa.nombre,
              tarifa.dia_semana,
              tarifa.hora_inicio,
              tarifa.hora_fin,
              tarifa.multiplicador,
              tarifa.activo ? 1 : 0,
              tarifa.id
            ],
            function (err) {
              if (err) reject(err)
              else resolve({ success: true })
            }
          )
        })
      })

      ipcMain.handle('delete-tarifa-especial', async (_event, id: number) => {
        return new Promise((resolve, reject) => {
          db.run('DELETE FROM TarifasEspeciales WHERE id = ?', [id], function (err) {
            if (err) reject(err)
            else resolve({ success: true })
          })
        })
      })

      ipcMain.handle('toggle-tarifa-especial', async (_event, id: number, activo: boolean) => {
        return new Promise((resolve, reject) => {
          db.run('UPDATE TarifasEspeciales SET activo = ? WHERE id = ?', [activo ? 1 : 0, id], function (err) {
            if (err) reject(err)
            else resolve({ success: true })
          })
        })
      })

      // --- Backup Management ---
      const backupScheduler = getBackupScheduler()
      
      // Initialize scheduler on startup
      backupScheduler.initialize()

      ipcMain.handle('crear-backup', async () => {
        try {
          const result = await backupScheduler.executeBackup()
          return result
        } catch (error: any) {
          return { success: false, filepath: '', message: error.message }
        }
      })

      ipcMain.handle('listar-backups', async () => {
        try {
          return backupScheduler.listBackups()
        } catch (error) {
          console.error('Error listing backups:', error)
          return []
        }
      })

      ipcMain.handle('restaurar-backup', async (_event, filepath: string) => {
        try {
          // Validate file exists
          if (!fs.existsSync(filepath)) {
            throw new Error('Archivo de backup no encontrado')
          }

          // Close current database connection
          await closeDatabase()

          // Get current DB path
          const dbPath = path.join(app.getPath('appData'), 'parqueadero.db')

          // Backup current DB before restoring (safety measure)
          const safetyBackupPath = path.join(
            app.getPath('appData'),
            `parqueadero_pre_restore_${Date.now()}.db`
          )
          fs.copyFileSync(dbPath, safetyBackupPath)

          // Restore backup
          fs.copyFileSync(filepath, dbPath)

          // Reconnect to database
          await connectToDatabase()

          console.log('Backup restored successfully')
          return { success: true }
        } catch (error: any) {
          console.error('Error restoring backup:', error)
          
          // Try to reconnect even if restore failed
          try {
            await connectToDatabase()
          } catch (reconnectError) {
            console.error('Failed to reconnect to database:', reconnectError)
          }

          return { success: false, message: error.message }
        }
      })

      ipcMain.handle('eliminar-backup', async (_event, filepath: string) => {
        try {
          const success = backupScheduler.deleteBackup(filepath)
          return { success }
        } catch (error: any) {
          return { success: false, message: error.message }
        }
      })

      ipcMain.handle('exportar-backup', async (_event, filepath: string) => {
        try {
          const result = await dialog.showSaveDialog({
            title: 'Exportar Backup',
            defaultPath: `parqueadero_backup_${Date.now()}.db`,
            filters: [{ name: 'Base de Datos SQLite', extensions: ['db'] }]
          })

          if (result.canceled || !result.filePath) {
            return { success: false, message: 'Exportación cancelada' }
          }

          fs.copyFileSync(filepath, result.filePath)
          return { success: true, newPath: result.filePath }
        } catch (error: any) {
          return { success: false, message: error.message }
        }
      })

      ipcMain.handle('get-config-backup', async () => {
        try {
          return backupScheduler.getConfig()
        } catch (error) {
          console.error('Error getting backup config:', error)
          return {
            enabled: false,
            frequency: 'daily' as const,
            lastBackup: null,
            maxBackups: 30
          }
        }
      })

      ipcMain.handle('set-config-backup', async (_event, config) => {
        try {
          backupScheduler.saveConfig(config)
          return { success: true }
        } catch (error: any) {
          return { success: false, message: error.message }
        }
      })

      // --- Control de Caja (Turnos) ---
      ipcMain.handle('abrir-turno', async (_event, usuarioId: number) => {
        console.log('Solicitud abrir-turno recibida para usuario:', usuarioId)
        return new Promise((resolve, reject) => {
          db.get(
            'SELECT * FROM Turnos WHERE usuario_id = ? AND estado = "ABIERTO"',
            [usuarioId],
            (err, row) => {
              if (err) {
                console.error('Error al consultar turno abierto:', err)
                reject(err)
              } else if (row) {
                console.log('Usuario ya tiene turno abierto:', row)
                resolve({ success: false, message: 'Ya tienes un turno abierto.' })
              } else {
                const fechaInicio = new Date().toISOString()
                db.run(
                  'INSERT INTO Turnos (usuario_id, fecha_inicio) VALUES (?, ?)',
                  [usuarioId, fechaInicio],
                  function (err) {
                    if (err) {
                      console.error('Error al insertar turno:', err)
                      reject(err)
                    } else {
                      console.log('Turno abierto exitosamente. ID:', this.lastID)
                      resolve({ success: true, id: this.lastID })
                    }
                  }
                )
              }
            }
          )
        })
      })

      ipcMain.handle('get-turno-actual', async (_event, usuarioId: number) => {
        return new Promise((resolve, reject) => {
          db.get(
            'SELECT * FROM Turnos WHERE usuario_id = ? AND estado = "ABIERTO"',
            [usuarioId],
            (err, row) => {
              if (err) reject(err)
              else resolve(row || null)
            }
          )
        })
      })

      ipcMain.handle('cerrar-turno', async (_event, { usuarioId, turnoId }) => {
        console.log(`Cerrando turno ${turnoId} para usuario ${usuarioId}`)
        return new Promise((resolve, reject) => {
          db.get(
            'SELECT * FROM Turnos WHERE id = ? AND usuario_id = ?',
            [turnoId, usuarioId],
            (err, turno: any) => {
              if (err) {
                console.error('Error al buscar turno para cerrar:', err)
                return reject(err)
              }

              if (!turno) {
                console.warn('Turno no encontrado o no pertenece al usuario')
                return resolve({ success: false, message: 'Turno no encontrado.' })
              }
              
              const fechaInicio = turno.fecha_inicio
              const fechaFin = new Date().toISOString()
              
              console.log(`Calculando total entre ${fechaInicio} y ${fechaFin}`)

              const sqlTotal = `
              SELECT SUM(total_pagado) as total 
              FROM Registros 
              WHERE hora_salida >= ? AND hora_salida <= ?
              AND estado = 'PAGADO'
            `

              db.get(sqlTotal, [fechaInicio, fechaFin], (err, row: { total: number }) => {
                if (err) {
                  console.error('Error al calcular total del turno:', err)
                  return reject(err)
                }
                const total = row?.total || 0
                console.log(`Total calculado para el turno: ${total}`)

                db.run(
                  `UPDATE Turnos 
                 SET fecha_fin = ?, 
                     total_recaudado = ?, 
                     estado = 'CERRADO' 
                 WHERE id = ?`,
                  [fechaFin, total, turnoId],
                  function (err) {
                    if (err) {
                      console.error('Error al actualizar turno:', err)
                      reject(err)
                    } else {
                      console.log('Turno cerrado exitosamente')
                      resolve({ success: true, total, fechaInicio, fechaFin })
                    }
                  }
                )
              })
            }
          )
        })
      })

      const getDownloadsPath = () => {
        try {
          return app.getPath('downloads')
        } catch {
          return os.homedir()
        }
      }
      const createFilePath = (ext: string) =>
        path.join(getDownloadsPath(), `reporte_parqueadero_${Date.now()}.${ext}`)

      ipcMain.handle('exportar-excel', async (_event, registros: RegistroCompleto[]) => {
        try {
          const data = registros.map((r) => ({
            ID: r.id,
            Placa: r.placa,
            Tipo: r.tipo_nombre,
            Entrada: new Date(r.hora_entrada).toLocaleString(),
            Salida: r.hora_salida ? new Date(r.hora_salida).toLocaleString() : '',
            Total: r.total_pagado,
            Estado: r.estado
          }))

          const ws = xlsx.utils.json_to_sheet(data)
          
          const wscols = [
            { wch: 10 }, // ID
            { wch: 15 }, // Placa
            { wch: 15 }, // Tipo
            { wch: 20 }, // Entrada
            { wch: 20 }, // Salida
            { wch: 10 }, // Total
            { wch: 10 }  // Estado
          ]
          ws['!cols'] = wscols

          const wb = xlsx.utils.book_new()
          xlsx.utils.book_append_sheet(wb, ws, 'Registros')
          const filePath = createFilePath('xlsx')
          xlsx.writeFile(wb, filePath)

          shell.openPath(filePath)
          return { success: true, message: `Reporte guardado en ${filePath}`, filePath }
        } catch (err) {
          console.error(err)
          return { success: false, message: (err as Error).message, filePath: '' }
        }
      })

      ipcMain.handle('exportar-pdf', async (_event, registros: RegistroCompleto[]) => {
        const filePath = createFilePath('pdf')
        try {
          // Fetch config
          const configRows = await new Promise<any[]>((resolve, reject) => {
             db.all('SELECT * FROM Configuracion', (err, rows) => {
               if (err) reject(err)
               else resolve(rows)
             })
          })
          const config = configRows.reduce((acc, item) => {
            acc[item.key] = item.value
            return acc
          }, {} as Record<string, string>)

          const doc = new PDFDocument({ margin: 30, size: 'A4' })
          const writeStream = fs.createWriteStream(filePath)
          doc.pipe(writeStream)

          // Add Logo
          let yPos = 30
          if (config.logo_path) {
            try {
               // Remove file:// prefix if present for fs access
               const logoPath = config.logo_path.replace('file://', '')
               if (fs.existsSync(logoPath)) {
                 doc.image(logoPath, 30, 30, { width: 80 })
               }
            } catch (e) {
               console.error('Error loading logo for PDF:', e)
            }
          }

          // Header
          doc.font('Helvetica-Bold').fontSize(16).text(config.nombre_parqueadero || 'Parking System', { align: 'center' })
          doc.fontSize(9).font('Helvetica').text(`NIT: ${config.nit_rut || 'N/A'}`, { align: 'center' })
          doc.text(`Tel: ${config.telefono || 'N/A'}`, { align: 'center' })
          doc.text(config.direccion || '', { align: 'center' })
          doc.moveDown()
          
          doc.fontSize(14).font('Helvetica-Bold').text('Reporte de Movimientos', { align: 'center' })
          doc.fontSize(9).font('Helvetica').text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
          doc.moveDown()

          // Table
          const headers = ['ID', 'Placa', 'Tipo', 'Entrada', 'Salida', 'Total', 'Estado']
          const rows = registros.map((r) => [
            r.id.toString(),
            r.placa,
            r.tipo_nombre,
            new Date(r.hora_entrada).toLocaleString(),
            r.hora_salida ? new Date(r.hora_salida).toLocaleString() : '',
            r.total_pagado ? `$${r.total_pagado.toLocaleString()}` : '',
            r.estado
          ])

          const table = { headers, rows }

          await doc.table(table, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: () => doc.font('Helvetica').fontSize(8),
            width: 535,
            x: 30,
            padding: 4,
            columnSpacing: 4,
          })

          doc.end()

          return new Promise((resolve) => {
            writeStream.on('finish', () => {
              shell.openPath(filePath)
              resolve({ success: true, message: `Reporte guardado en ${filePath}`, filePath })
            })
          })
        } catch (err) {
          console.error(err)
          return { success: false, message: (err as Error).message, filePath: '' }
        }
      })

      // --- Exportar Reportes de Ventas ---
      ipcMain.handle('exportar-ventas-excel', async (_event, datos: any, tipo: string, fecha: string) => {
        try {
          const { registros, totalRecaudado, cantidadVehiculos, desglosePorTipo, desglosePorDia } = datos

          // Create workbook
          const wb = xlsx.utils.book_new()

          // Summary sheet
          const summaryData = [
            ['REPORTE DE VENTAS'],
            ['Tipo:', tipo === 'diario' ? 'Diario' : 'Mensual'],
            ['Fecha:', fecha],
            [''],
            ['RESUMEN'],
            ['Total Recaudado:', `$${totalRecaudado.toLocaleString()}`],
            ['Cantidad de Vehículos:', cantidadVehiculos],
            ['Promedio por Vehículo:', cantidadVehiculos > 0 ? `$${(totalRecaudado / cantidadVehiculos).toFixed(2)}` : '$0'],
            [''],
            ['DESGLOSE POR TIPO DE VEHÍCULO']
          ]

          // Add breakdown by type
          summaryData.push(['Tipo', 'Cantidad', 'Total'])
          desglosePorTipo.forEach((item: any) => {
            summaryData.push([item.tipo, item.cantidad, `$${item.total.toLocaleString()}`])
          })

          // Add breakdown by day for monthly reports
          if (tipo === 'mensual' && desglosePorDia) {
            summaryData.push([''])
            summaryData.push(['DESGLOSE POR DÍA'])
            summaryData.push(['Día', 'Cantidad', 'Total'])
            desglosePorDia.forEach((item: any) => {
              summaryData.push([item.dia, item.cantidad, `$${item.total.toLocaleString()}`])
            })
          }

          const wsSummary = xlsx.utils.aoa_to_sheet(summaryData)
          xlsx.utils.book_append_sheet(wb, wsSummary, 'Resumen')

          // Details sheet
          const detailsData = registros.map((r: any) => ({
            ID: r.id,
            Placa: r.placa,
            Tipo: r.tipo_nombre,
            Entrada: new Date(r.hora_entrada).toLocaleString(),
            Salida: r.hora_salida ? new Date(r.hora_salida).toLocaleString() : '',
            Total: r.total_pagado
          }))

          const wsDetails = xlsx.utils.json_to_sheet(detailsData)
          const wscols = [
            { wch: 10 }, // ID
            { wch: 15 }, // Placa
            { wch: 15 }, // Tipo
            { wch: 20 }, // Entrada
            { wch: 20 }, // Salida
            { wch: 10 }  // Total
          ]
          wsDetails['!cols'] = wscols
          xlsx.utils.book_append_sheet(wb, wsDetails, 'Detalle')

          const fileName = `ventas_${tipo}_${fecha.replace(/[/:]/g, '-')}.xlsx`
          const filePath = path.join(getDownloadsPath(), fileName)
          xlsx.writeFile(wb, filePath)

          shell.openPath(filePath)
          return { success: true, message: `Reporte guardado en ${filePath}`, filePath }
        } catch (err) {
          console.error(err)
          return { success: false, message: (err as Error).message, filePath: '' }
        }
      })

      ipcMain.handle('exportar-ventas-pdf', async (_event, datos: any, tipo: string, fecha: string) => {
        const fileName = `ventas_${tipo}_${fecha.replace(/[/:]/g, '-')}.pdf`
        const filePath = path.join(getDownloadsPath(), fileName)
        
        try {
          const { registros, totalRecaudado, cantidadVehiculos, desglosePorTipo, desglosePorDia } = datos

          // Fetch config
          const configRows = await new Promise<any[]>((resolve, reject) => {
            db.all('SELECT * FROM Configuracion', (err, rows) => {
              if (err) reject(err)
              else resolve(rows)
            })
          })
          const config = configRows.reduce((acc, item) => {
            acc[item.key] = item.value
            return acc
          }, {} as Record<string, string>)

          const doc = new PDFDocument({ margin: 30, size: 'A4' })
          const writeStream = fs.createWriteStream(filePath)
          doc.pipe(writeStream)

          // Add Logo
          if (config.logo_path) {
            try {
              const logoPath = config.logo_path.replace('file://', '')
              if (fs.existsSync(logoPath)) {
                doc.image(logoPath, 30, 30, { width: 80 })
              }
            } catch (e) {
              console.error('Error loading logo for PDF:', e)
            }
          }

          // Header
          doc.font('Helvetica-Bold').fontSize(16).text(config.nombre_parqueadero || 'Parking System', { align: 'center' })
          doc.fontSize(9).font('Helvetica').text(`NIT: ${config.nit_rut || 'N/A'}`, { align: 'center' })
          doc.text(`Tel: ${config.telefono || 'N/A'}`, { align: 'center' })
          doc.text(config.direccion || '', { align: 'center' })
          doc.moveDown()

          // Title
          const titulo = tipo === 'diario' ? 'Reporte de Ventas Diarias' : 'Reporte de Ventas Mensuales'
          doc.fontSize(14).font('Helvetica-Bold').text(titulo, { align: 'center' })
          doc.fontSize(9).font('Helvetica').text(`Fecha: ${fecha}`, { align: 'center' })
          doc.text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
          doc.moveDown()

          // Summary
          doc.fontSize(12).font('Helvetica-Bold').text('RESUMEN')
          doc.fontSize(10).font('Helvetica')
          doc.text(`Total Recaudado: $${totalRecaudado.toLocaleString()}`)
          doc.text(`Cantidad de Vehículos: ${cantidadVehiculos}`)
          const promedio = cantidadVehiculos > 0 ? (totalRecaudado / cantidadVehiculos).toFixed(2) : '0'
          doc.text(`Promedio por Vehículo: $${promedio}`)
          doc.moveDown()

          // Breakdown by type
          doc.fontSize(11).font('Helvetica-Bold').text('Desglose por Tipo de Vehículo')
          doc.fontSize(9).font('Helvetica')
          
          const tipoHeaders = ['Tipo', 'Cantidad', 'Total']
          const tipoRows = desglosePorTipo.map((item: any) => [
            item.tipo,
            item.cantidad.toString(),
            `$${item.total.toLocaleString()}`
          ])

          await doc.table({ headers: tipoHeaders, rows: tipoRows }, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: () => doc.font('Helvetica').fontSize(8),
            width: 300,
            padding: 4
          })

          doc.moveDown()

          // Breakdown by day for monthly reports
          if (tipo === 'mensual' && desglosePorDia && desglosePorDia.length > 0) {
            doc.fontSize(11).font('Helvetica-Bold').text('Desglose por Día')
            doc.fontSize(9).font('Helvetica')

            const diaHeaders = ['Día', 'Cantidad', 'Total']
            const diaRows = desglosePorDia.slice(0, 31).map((item: any) => [
              item.dia,
              item.cantidad.toString(),
              `$${item.total.toLocaleString()}`
            ])

            await doc.table({ headers: diaHeaders, rows: diaRows }, {
              prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
              prepareRow: () => doc.font('Helvetica').fontSize(8),
              width: 300,
              padding: 4
            })

            doc.moveDown()
          }

          // Details table (limited to first 50 records to avoid huge PDFs)
          doc.addPage()
          doc.fontSize(12).font('Helvetica-Bold').text('DETALLE DE TRANSACCIONES', { align: 'center' })
          doc.moveDown()

          const headers = ['ID', 'Placa', 'Tipo', 'Salida', 'Total']
          const rows = registros.slice(0, 50).map((r: any) => [
            r.id.toString(),
            r.placa,
            r.tipo_nombre,
            r.hora_salida ? new Date(r.hora_salida).toLocaleString() : '',
            r.total_pagado ? `$${r.total_pagado.toLocaleString()}` : ''
          ])

          await doc.table({ headers, rows }, {
            prepareHeader: () => doc.font('Helvetica-Bold').fontSize(8),
            prepareRow: () => doc.font('Helvetica').fontSize(7),
            width: 535,
            x: 30,
            padding: 3,
            columnSpacing: 3
          })

          if (registros.length > 50) {
            doc.moveDown()
            doc.fontSize(8).font('Helvetica-Oblique')
              .text(`Mostrando 50 de ${registros.length} registros. Descargue el Excel para ver todos.`, { align: 'center' })
          }

          doc.end()

          return new Promise((resolve) => {
            writeStream.on('finish', () => {
              shell.openPath(filePath)
              resolve({ success: true, message: `Reporte guardado en ${filePath}`, filePath })
            })
          })
        } catch (err) {
          console.error(err)
          return { success: false, message: (err as Error).message, filePath: '' }
        }
      })


      ipcMain.handle('imprimir-recibo', async () => {
        if (!mainWindow) {
          return
        }
        const printers = await mainWindow.webContents.getPrintersAsync()

        const options: WebContentsPrintOptions = {
          silent: true,
          printBackground: true,
          margins: {
            marginType: 'none'
          }
        }

        const thermalPrinter = printers.find(
          (p) => p.name.includes('POS') || p.name.includes('Ticket') || p.name.includes('Receipt')
        )
        if (thermalPrinter) {
          options.deviceName = thermalPrinter.name
        }

        mainWindow.webContents.print(options, (success, reason) => {
          if (!success) {
            console.error('Fallo al imprimir:', reason)
          }
        })
      })

      ipcMain.handle('get-configuracion', async () => {
        return new Promise<ConfiguracionItem[]>((resolve, reject) => {
          db.all('SELECT * FROM Configuracion', (err, rows: ConfiguracionItem[]) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle('update-configuracion', async (_event, item: ConfiguracionItem) => {
        return new Promise((resolve, reject) => {
          const sql = 'UPDATE Configuracion SET value = ? WHERE key = ?'
          db.run(sql, [item.value, item.key], (err) => {
            if (err) reject(err)
            else {
              registrarAuditoria(null, 'CONFIG_UPDATE', `Clave: ${item.key}, Valor: ${item.value}`)
              resolve({ success: true })
            }
          })
        })
      })

      ipcMain.handle('get-auditoria', async (_event, filtros?: { fechaInicio?: string, fechaFin?: string, usuarioId?: number }) => {
        return new Promise((resolve, reject) => {
          let sql = `
            SELECT a.*, u.username 
            FROM Auditoria a 
            LEFT JOIN Usuarios u ON a.usuario_id = u.id
            WHERE 1=1
          `
          const params: any[] = []

          if (filtros?.fechaInicio) {
            sql += ' AND date(a.fecha) >= ?'
            params.push(filtros.fechaInicio)
          }
          if (filtros?.fechaFin) {
            sql += ' AND date(a.fecha) <= ?'
            params.push(filtros.fechaFin)
          }
          if (filtros?.usuarioId) {
            sql += ' AND a.usuario_id = ?'
            params.push(filtros.usuarioId)
          }

          sql += ' ORDER BY a.fecha DESC LIMIT 100'

          db.all(sql, params, (err, rows) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      ipcMain.handle(
        'create-tipo-vehiculo',
        async (_event, data: { nombre: string; tarifa_por_minuto: number }) => {
          return new Promise((resolve, reject) => {
            const sql = 'INSERT INTO TipoVehiculo (nombre, tarifa_por_minuto) VALUES (?, ?)'
            db.run(sql, [data.nombre, data.tarifa_por_minuto], function (err) {
              if (err) reject(err)
              else resolve({ success: true, id: this.lastID })
            })
          })
        }
      )

      ipcMain.handle('update-tipo-vehiculo', async (_event, data: TipoVehiculo) => {
        return new Promise((resolve, reject) => {
          const sql = 'UPDATE TipoVehiculo SET nombre = ?, tarifa_por_minuto = ? WHERE id = ?'
          db.run(sql, [data.nombre, data.tarifa_por_minuto, data.id], (err) => {
            if (err) reject(err)
            else resolve({ success: true })
          })
        })
      })

      ipcMain.handle('delete-tipo-vehiculo', async (_event, id: number) => {
        return new Promise((resolve, reject) => {
          const sql = 'DELETE FROM TipoVehiculo WHERE id = ?'
          db.run(sql, [id], (err) => {
            if (err) {
              reject(new Error('No se puede borrar el tipo, está siendo usado en los registros.'))
            } else {
              resolve({ success: true, message: 'Tipo de vehículo eliminado.' })
            }
          })
        })
      })

      // ============================
      // PRINT ENHANCEMENTS HANDLERS
      // ============================

      // Get available system printers
      ipcMain.handle('get-printers', async () => {
        try {
          const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0]
          if (!win) {
            return []
          }
          // Use getPrintersAsync (modern) or getPrinters (legacy fallback)
          const printers = await (win.webContents.getPrintersAsync
            ? win.webContents.getPrintersAsync()
            : Promise.resolve(win.webContents.getPrinters()))

          return printers.map((p) => ({
            name: p.name,
            displayName: p.displayName || p.name,
            isDefault: p.isDefault || false
          }))
        } catch (error: unknown) {
          console.error('Error getting printers:', error)
          return []
        }
      })

      // Direct Printing
      ipcMain.handle('print-direct', async (_event, { content, printerName }) => {
        return new Promise((resolve, reject) => {
          const workerWindow = new BrowserWindow({
            show: false,
            webPreferences: {
              nodeIntegration: false,
              contextIsolation: true
            }
          })

          workerWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(content))

          workerWindow.webContents.on('did-finish-load', () => {
            const options: WebContentsPrintOptions = {
              silent: true,
              deviceName: printerName
            }
            
            workerWindow.webContents.print(options, (success, errorType) => {
              if (!success) {
                console.error('Print failed:', errorType)
                reject(new Error(errorType))
              } else {
                resolve(true)
              }
              workerWindow.close()
            })
          })
        })
      })

      // Upload and save logo
      ipcMain.handle('upload-logo', async (_event, base64Data: string, fileName: string) => {
        try {
          const userDataPath = app.getPath('userData')
          const logosDir = path.join(userDataPath, 'logos')

          // Create logos directory if it doesn't exist
          if (!fs.existsSync(logosDir)) {
            fs.mkdirSync(logosDir, { recursive: true })
          }

          // Extract base64 data (remove data:image/... prefix if present)
          const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, '')
          const buffer = Buffer.from(base64Image, 'base64')

          // Save with original extension
          const ext = path.extname(fileName) || '.png'
          const logoPath = path.join(logosDir, `logo${ext}`)

          fs.writeFileSync(logoPath, buffer)

          return { success: true, path: logoPath }
        } catch (error: unknown) {
          const err = error as Error
          console.error('Error uploading logo:', err)
          return { success: false, error: err.message }
        }
      })

      // Delete logo
      ipcMain.handle('delete-logo', async (_event, logoPath: string) => {
        try {
          if (fs.existsSync(logoPath)) {
            fs.unlinkSync(logoPath)
            return { success: true }
          }
          return { success: false, error: 'File not found' }
        } catch (error: unknown) {
          const err = error as Error
          console.error('Error deleting logo:', err)
          return { success: false, error: err.message }
        }
      })

      // ============================
      // ADVANCED REPORTS HANDLERS
      // ============================



      // Reporte por Operador
      ipcMain.handle('get-reporte-operador', async (_event, fechaInicio: string, fechaFin: string) => {
        return new Promise((resolve, reject) => {
          // Usamos la tabla Turnos para el reporte por operador ya que Registros no tiene usuario_id
          const query = `
            SELECT 
              u.username as operador,
              COUNT(t.id) as total_tickets, -- En realidad son turnos, pero mantenemos el nombre del campo para el frontend
              SUM(t.total_recaudado) as total_recaudado
            FROM Turnos t
            LEFT JOIN Usuarios u ON t.usuario_id = u.id
            WHERE date(t.fecha_inicio) BETWEEN ? AND ?
            GROUP BY u.username
            ORDER BY total_recaudado DESC
          `
          db.all(query, [fechaInicio, fechaFin], (err, rows) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      // Análisis Horario (Actividad por hora)
      ipcMain.handle('get-actividad-horas', async (_event, fechaInicio: string, fechaFin: string) => {
        return new Promise((resolve, reject) => {
          // Usamos Registros y hora_entrada/hora_salida
          const queryEntradas = `
            SELECT strftime('%H', hora_entrada) as hora, COUNT(*) as cantidad
            FROM Registros
            WHERE date(hora_entrada) BETWEEN ? AND ?
            GROUP BY hora
          `
          const querySalidas = `
            SELECT strftime('%H', hora_salida) as hora, COUNT(*) as cantidad
            FROM Registros
            WHERE hora_salida IS NOT NULL AND date(hora_salida) BETWEEN ? AND ?
            GROUP BY hora
          `

          db.all(queryEntradas, [fechaInicio, fechaFin], (err, entradas) => {
            if (err) return reject(err)

            db.all(querySalidas, [fechaInicio, fechaFin], (err2, salidas) => {
              if (err2) return reject(err2)

              // Combinar resultados
              const actividad: any[] = []
              for (let i = 0; i < 24; i++) {
                const h = i.toString().padStart(2, '0')
                const ent = entradas.find((e: any) => e.hora === h)
                const sal = salidas.find((s: any) => s.hora === h)
                actividad.push({
                  hora: `${h}:00`,
                  entradas: ent ? ent.cantidad : 0,
                  salidas: sal ? sal.cantidad : 0
                })
              }
              resolve(actividad)
            })
          })
        })
      })

      // Vehículos Frecuentes
      ipcMain.handle('get-vehiculos-frecuentes', async () => {
        return new Promise((resolve, reject) => {
          const query = `
            SELECT placa, COUNT(*) as visitas, MAX(hora_entrada) as ultima_visita
            FROM Registros
            GROUP BY placa
            ORDER BY visitas DESC
            LIMIT 10
          `
          db.all(query, [], (err, rows) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      // Comparativo Mensual
      ipcMain.handle('get-comparativo-mensual', async () => {
        return new Promise((resolve, reject) => {
          // Usamos Registros y total_pagado
          const query = `
            SELECT strftime('%Y-%m', hora_salida) as mes, SUM(total_pagado) as total
            FROM Registros
            WHERE hora_salida >= date('now', '-12 months')
            GROUP BY mes
            ORDER BY mes ASC
          `
          db.all(query, [], (err, rows) => {
            if (err) reject(err)
            else resolve(rows)
          })
        })
      })

      // Native Notifications
      ipcMain.handle('show-native-notification', async (_event, { title, body, urgency }) => {
        try {
          if (Notification.isSupported()) {
            const notification = new Notification({
              title,
              body,
              urgency: urgency || 'normal',
              icon: icon
            })
            
            notification.show()
            
            // Bring window to front when notification is clicked
            notification.on('click', () => {
              if (mainWindow) {
                if (mainWindow.isMinimized()) mainWindow.restore()
                mainWindow.focus()
              }
            })
            
            return { success: true }
          } else {
            console.warn('Native notifications not supported on this platform')
            return { success: false, error: 'Not supported' }
          }
        } catch (error) {
          console.error('Error showing native notification:', error)
          return { success: false, error: error.message }
        }
      })
    }
  } catch (error) {
    console.error('Error fatal al iniciar la base de datos:', error)
  }

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}

if (typeof app !== 'undefined' && app.on) {
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
