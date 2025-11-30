/* eslint-disable prettier/prettier */
import * as sqlite3 from 'sqlite3'
import path from 'path'
import * as bcrypt from 'bcrypt'

export type SqliteDatabase = sqlite3.Database

const USE_NUBE = false
const dbPath = path.join(
  process.env.APPDATA || path.join(process.env.HOME || '', '.config'),
  'parqueadero.db'
)

let dbInstance: SqliteDatabase | null = null

const connectToDatabase = (): Promise<SqliteDatabase> => {
  if (dbInstance) {
    return Promise.resolve(dbInstance)
  }

  return new Promise((resolve, reject) => {
    if (USE_NUBE) {
      console.log('Modo Nube aún no implementado')
      reject(new Error('Modo Nube no implementado'))
    } else {
      console.log('Usando base de datos local (SQLite) en:', dbPath)

      const db = new (sqlite3.verbose().Database)(dbPath, (err) => {
        if (err) {
          console.error('Error al abrir la base de datos SQLite:', err.message)
          reject(err)
        } else {
          console.log('Base de datos SQLite conectada.')

          db.exec(
            `
            CREATE TABLE IF NOT EXISTS TipoVehiculo (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              nombre TEXT NOT NULL,
              tarifa_por_minuto REAL NOT NULL,
              tiempo_cortesia_minutos INTEGER DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS Registros (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              placa TEXT NOT NULL,
              tipo_vehiculo_id INTEGER NOT NULL,
              tipo_nombre TEXT NOT NULL,
              hora_entrada TEXT NOT NULL DEFAULT (datetime('now','localtime')),
              hora_salida TEXT NULL,
              total_pagado REAL NULL,
              estado TEXT NOT NULL DEFAULT 'DENTRO',
              descuento_porcentaje REAL DEFAULT 0,
              descuento_monto REAL DEFAULT 0,
              motivo_descuento TEXT,
              FOREIGN KEY(tipo_vehiculo_id) REFERENCES TipoVehiculo(id)
            );
            CREATE TABLE IF NOT EXISTS Auditoria (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
              usuario_id INTEGER,
              accion TEXT NOT NULL,
              detalles TEXT,
              FOREIGN KEY(usuario_id) REFERENCES Usuarios(id)
            );
            CREATE TABLE IF NOT EXISTS TarifasEspeciales (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              tipo_vehiculo_id INTEGER NOT NULL,
              nombre TEXT NOT NULL,
              dia_semana INTEGER,
              hora_inicio TEXT,
              hora_fin TEXT,
              multiplicador REAL NOT NULL,
              activo INTEGER DEFAULT 1,
              FOREIGN KEY (tipo_vehiculo_id) REFERENCES TipoVehiculo (id)
            );
            CREATE TABLE IF NOT EXISTS Configuracion (
              key TEXT PRIMARY KEY NOT NULL,
              value TEXT
            );
            CREATE TABLE IF NOT EXISTS Usuarios (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              username TEXT NOT NULL UNIQUE,
              password TEXT NOT NULL,
              role TEXT NOT NULL,
              nombre TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS Turnos (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              usuario_id INTEGER NOT NULL,
              fecha_inicio TEXT NOT NULL DEFAULT (datetime('now','localtime')),
              fecha_fin TEXT NULL,
              total_recaudado REAL DEFAULT 0,
              estado TEXT NOT NULL DEFAULT 'ABIERTO',
              FOREIGN KEY(usuario_id) REFERENCES Usuarios(id)
            );

            INSERT OR IGNORE INTO TipoVehiculo (nombre, tarifa_por_minuto) VALUES
              ('Carro', 60.0),
              ('Moto', 30.0);
            
            INSERT OR IGNORE INTO Configuracion (key, value) VALUES
              ('nombre_parqueadero', 'Mi Parqueadero'),
              ('nit_rut', '123.456.789-0'),
              ('telefono', '+57 300 000 0000'),
              ('direccion', 'Calle Falsa 123, Bogotá'),
              ('fraccion_minutos', '0'),
              ('capacidad_maxima', '50'),
              ('logo_path', ''),
              ('default_printer', '');

            CREATE INDEX IF NOT EXISTS idx_registros_placa ON Registros(placa);
            CREATE INDEX IF NOT EXISTS idx_registros_estado ON Registros(estado);
          `,
            async (err) => {
              if (err) {
                console.error('Error al crear tablas:', err.message)
                reject(err)
              } else {
                console.log('Tablas verificadas y listas.')
                
                // Migrations: Add columns if they don't exist
            db.run(`
              ALTER TABLE TipoVehiculo ADD COLUMN tiempo_cortesia_minutos INTEGER DEFAULT 0
            `, (err) => {
              // Ignore error if column already exists
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding tiempo_cortesia_minutos:', err)
              }
            })

            db.run(`
              ALTER TABLE Registros ADD COLUMN descuento_porcentaje REAL DEFAULT 0
            `, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding descuento_porcentaje:', err)
              }
            })

            db.run(`
              ALTER TABLE Registros ADD COLUMN descuento_monto REAL DEFAULT 0
            `, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding descuento_monto:', err)
              }
            })

            db.run(`
              ALTER TABLE Registros ADD COLUMN motivo_descuento TEXT
            `, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding motivo_descuento:', err)
              }
            })

            db.run(`
              ALTER TABLE Registros ADD COLUMN usuario_id INTEGER
            `, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding usuario_id:', err)
              }
            })

            // Insert default config values
                // Hash admin password and insert if doesn't exist
                const hashedPassword = await bcrypt.hash('admin123', 10)
                db.run(
                  'INSERT OR IGNORE INTO Usuarios (username, password, role, nombre) VALUES (?, ?, ?, ?)',
                  ['admin', hashedPassword, 'ADMIN', 'Administrador Principal'],
                  (insertErr) => {
                    if (insertErr) {
                      console.error('Error al insertar usuario admin:', insertErr.message)
                    } else {
                      console.log('Usuario admin verificado.')
                    }

                    // Migrate existing plain text passwords to hashed passwords
                    db.all('SELECT id, password FROM Usuarios', async (selectErr, rows: any[]) => {
                      if (selectErr) {
                        console.error('Error al verificar contraseñas:', selectErr.message)
                      } else if (rows) {
                        for (const row of rows) {
                          // Check if password is not already hashed (bcrypt hashes start with $2b$ or $2a$)
                          if (!row.password.startsWith('$2')) {
                            console.log(`Migrando contraseña para usuario ID ${row.id}`)
                            const hashed = await bcrypt.hash(row.password, 10)
                            db.run(
                              'UPDATE Usuarios SET password = ? WHERE id = ?',
                              [hashed, row.id],
                              (updateErr) => {
                                if (updateErr) {
                                  console.error(`Error al migrar contraseña del usuario ${row.id}:`, updateErr.message)
                                } else {
                                  console.log(`Contraseña migrada para usuario ID ${row.id}`)
                                }
                              }
                            )
                          }
                        }
                      }

                      dbInstance = db
                      resolve(dbInstance)
                    })
                  }
                )
              }
            }
          )
        }
      })
    }
  })
}

export { connectToDatabase }

export function closeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      dbInstance.close((err) => {
        if (err) {
          console.error('Error closing database:', err)
          reject(err)
        } else {
          console.log('Database closed successfully')
          dbInstance = null
          resolve()
        }
      })
    } else {
      resolve()
    }
  })
}
