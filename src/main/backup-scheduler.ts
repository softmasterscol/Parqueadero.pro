/* eslint-disable prettier/prettier */
import * as schedule from 'node-schedule'
import * as fs from 'fs'
import * as path from 'path'
import { app } from 'electron'

export interface BackupConfig {
  enabled: boolean
  frequency: 'daily' | 'weekly'
  lastBackup: string | null
  maxBackups: number
}

class BackupScheduler {
  private job: schedule.Job | null = null
  private config: BackupConfig
  private backupDir: string
  private dbPath: string
  private configFilePath: string

  constructor() {
    this.backupDir = path.join(app.getPath('appData'), 'parqueadero-backups')
    this.dbPath = path.join(app.getPath('appData'), 'parqueadero.db')
    this.configFilePath = path.join(app.getPath('appData'), 'backup-config.json')

    // Create backup directory if it doesn't exist
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true })
    }

    // Load configuration
    this.config = this.loadConfig()
  }

  private loadConfig(): BackupConfig {
    try {
      if (fs.existsSync(this.configFilePath)) {
        const data = fs.readFileSync(this.configFilePath, 'utf8')
        return JSON.parse(data)
      }
    } catch (error) {
      console.error('Error loading backup config:', error)
    }

    // Default configuration
    return {
      enabled: false,
      frequency: 'daily',
      lastBackup: null,
      maxBackups: 30
    }
  }

  saveConfig(config: BackupConfig): void {
    try {
      this.config = config
      fs.writeFileSync(this.configFilePath, JSON.stringify(config, null, 2))
      console.log('Backup configuration saved')

      // Update schedule if needed
      if (config.enabled) {
        this.startSchedule(config.frequency)
      } else {
        this.stopSchedule()
      }
    } catch (error) {
      console.error('Error saving backup config:', error)
      throw error
    }
  }

  getConfig(): BackupConfig {
    return { ...this.config }
  }

  startSchedule(frequency: 'daily' | 'weekly'): void {
    this.stopSchedule() // Stop existing schedule if any

    const cronExpression = frequency === 'daily' 
      ? '0 2 * * *'      // Daily at 2 AM
      : '0 2 * * 0'      // Weekly on Sunday at 2 AM

    this.job = schedule.scheduleJob(cronExpression, async () => {
      console.log(`Executing scheduled backup (${frequency})`)
      await this.executeBackup()
    })

    console.log(`Backup schedule started: ${frequency}`)
  }

  stopSchedule(): void {
    if (this.job) {
      this.job.cancel()
      this.job = null
      console.log('Backup schedule stopped')
    }
  }

  async executeBackup(): Promise<{ success: boolean; filepath: string; message?: string }> {
    try {
      // Check if database file exists
      if (!fs.existsSync(this.dbPath)) {
        throw new Error('Database file not found')
      }

      // Generate backup filename with timestamp
      const timestamp = new Date().toISOString().replace(/:/g, '-').replace(/\..+/, '')
      const backupFilename = `backup_${timestamp}.db`
      const backupPath = path.join(this.backupDir, backupFilename)

      // Copy database file
      fs.copyFileSync(this.dbPath, backupPath)

      // Update last backup time
      this.config.lastBackup = new Date().toISOString()
      fs.writeFileSync(this.configFilePath, JSON.stringify(this.config, null, 2))

      // Clean up old backups
      await this.cleanupOldBackups()

      console.log(`Backup created successfully: ${backupFilename}`)
      return { success: true, filepath: backupPath }
    } catch (error: any) {
      console.error('Error creating backup:', error)
      return { success: false, filepath: '', message: error.message }
    }
  }

  private async cleanupOldBackups(): Promise<void> {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(file => file.startsWith('backup_') && file.endsWith('.db'))
        .map(file => ({
          name: file,
          path: path.join(this.backupDir, file),
          time: fs.statSync(path.join(this.backupDir, file)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time) // Sort by newest first

      // Keep only the latest N backups
      const backupsToDelete = files.slice(this.config.maxBackups)
      
      for (const backup of backupsToDelete) {
        fs.unlinkSync(backup.path)
        console.log(`Deleted old backup: ${backup.name}`)
      }
    } catch (error) {
      console.error('Error cleaning up old backups:', error)
    }
  }

  listBackups(): Array<{ filename: string; filepath: string; fecha: string; tamano: number }> {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(file => file.startsWith('backup_') && file.endsWith('.db'))
        .map(file => {
          const filepath = path.join(this.backupDir, file)
          const stats = fs.statSync(filepath)
          return {
            filename: file,
            filepath: filepath,
            fecha: stats.mtime.toISOString(),
            tamano: stats.size
          }
        })
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

      return files
    } catch (error) {
      console.error('Error listing backups:', error)
      return []
    }
  }

  deleteBackup(filepath: string): boolean {
    try {
      if (fs.existsSync(filepath) && filepath.includes('parqueadero-backups')) {
        fs.unlinkSync(filepath)
        console.log(`Backup deleted: ${filepath}`)
        return true
      }
      return false
    } catch (error) {
      console.error('Error deleting backup:', error)
      return false
    }
  }

  // Initialize schedule on startup if enabled
  initialize(): void {
    if (this.config.enabled) {
      this.startSchedule(this.config.frequency)
      console.log('Backup scheduler initialized from saved configuration')
    }
  }
}

// Singleton instance
let scheduler: BackupScheduler | null = null

export function getBackupScheduler(): BackupScheduler {
  if (!scheduler) {
    scheduler = new BackupScheduler()
  }
  return scheduler
}
