// AudioManager - Singleton para gestión de sonidos
class AudioManager {
  private static instance: AudioManager | null = null
  private enabled: boolean = true
  private volume: number = 0.5
  private sounds: Map<string, HTMLAudioElement> = new Map()
  private initialized: boolean = false

  private constructor() {
    // No hacer nada en el constructor para evitar errores de inicialización
  }

  private initialize(): void {
    if (this.initialized) return
    
    try {
      // Cargar configuración de localStorage de forma segura
      const savedEnabled = localStorage.getItem('audio-enabled')
      this.enabled = savedEnabled !== 'false' // Por defecto activado
      
      const savedVolume = localStorage.getItem('audio-volume')
      this.volume = savedVolume ? parseFloat(savedVolume) : 0.5
      
      // Pre-cargar sonidos usando Web Audio API con data URLs (sonidos sintéticos)
      this.initializeSounds()
      this.initialized = true
    } catch (error) {
      console.warn('Error initializing AudioManager:', error)
      this.initialized = true // Marcar como inicializado para evitar reintentos
    }
  }

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager()
    }
    return AudioManager.instance
  }

  private initializeSounds(): void {
    // Crear sonidos sintéticos usando Web Audio API
    // Estos son más ligeros que archivos MP3 y funcionan en todos los navegadores
    
    // Sonido de éxito: tono ascendente agradable
    this.createTone('success', [523.25, 659.25], 0.1, 'sine')
    
    // Sonido de error: tono descendente
    this.createTone('error', [392, 311.13], 0.15, 'square')
    
    // Sonido de advertencia: tono medio repetido
    this.createTone('warning', [440, 440], 0.1, 'triangle')
    
    // Sonido de info: tono suave
    this.createTone('info', [523.25], 0.08, 'sine')
  }

  private createTone(
    name: string,
    frequencies: number[],
    duration: number,
    type: OscillatorType = 'sine'
  ): void {
    try {
      // Verificar si AudioContext está disponible
      if (typeof window === 'undefined' || !window.AudioContext && !(window as any).webkitAudioContext) {
        console.warn('AudioContext not available')
        return
      }

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.type = type
      oscillator.frequency.value = frequencies[0]

      // Envelope para suavizar el sonido
      gainNode.gain.setValueAtTime(0, audioContext.currentTime)
      gainNode.gain.linearRampToValueAtTime(this.volume * 0.3, audioContext.currentTime + 0.01)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration)

      // Si hay múltiples frecuencias, crear transición
      if (frequencies.length > 1) {
        const transitionTime = duration / frequencies.length
        frequencies.forEach((freq, index) => {
          oscillator.frequency.setValueAtTime(
            freq,
            audioContext.currentTime + index * transitionTime
          )
        })
      }

      // Guardar una función para reproducir este sonido
      const audio = document.createElement('audio')
      audio.setAttribute('data-sound', name)
      this.sounds.set(name, audio)

      // Guardar la función de reproducción
      ;(audio as any)._play = () => {
        try {
          const newOscillator = audioContext.createOscillator()
          const newGainNode = audioContext.createGain()

          newOscillator.connect(newGainNode)
          newGainNode.connect(audioContext.destination)

          newOscillator.type = type
          newOscillator.frequency.value = frequencies[0]

          newGainNode.gain.setValueAtTime(0, audioContext.currentTime)
          newGainNode.gain.linearRampToValueAtTime(
            this.volume * 0.3,
            audioContext.currentTime + 0.01
          )
          newGainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration)

          if (frequencies.length > 1) {
            const transitionTime = duration / frequencies.length
            frequencies.forEach((freq, index) => {
              newOscillator.frequency.setValueAtTime(
                freq,
                audioContext.currentTime + index * transitionTime
              )
            })
          }

          newOscillator.start(audioContext.currentTime)
          newOscillator.stop(audioContext.currentTime + duration)
        } catch (err) {
          console.warn('Error in audio playback:', err)
        }
      }
    } catch (error) {
      console.warn('Error creating audio tone:', error)
    }
  }

  private playSound(name: string): void {
    if (!this.initialized) {
      this.initialize()
    }
    
    if (!this.enabled) return

    const audio = this.sounds.get(name)
    if (audio && (audio as any)._play) {
      try {
        ;(audio as any)._play()
      } catch (error) {
        console.warn(`Error playing sound ${name}:`, error)
      }
    }
  }

  public playSuccess(): void {
    this.playSound('success')
  }

  public playError(): void {
    this.playSound('error')
  }

  public playWarning(): void {
    this.playSound('warning')
  }

  public playInfo(): void {
    this.playSound('info')
  }

  public setEnabled(enabled: boolean): void {
    if (!this.initialized) {
      this.initialize()
    }
    
    this.enabled = enabled
    try {
      localStorage.setItem('audio-enabled', String(enabled))
    } catch (error) {
      console.warn('Error saving audio-enabled setting:', error)
    }
  }

  public isEnabled(): boolean {
    if (!this.initialized) {
      this.initialize()
    }
    return this.enabled
  }

  public setVolume(volume: number): void {
    if (!this.initialized) {
      this.initialize()
    }
    
    this.volume = Math.max(0, Math.min(1, volume)) // Clamp entre 0 y 1
    try {
      localStorage.setItem('audio-volume', String(this.volume))
    } catch (error) {
      console.warn('Error saving audio-volume setting:', error)
    }
  }

  public getVolume(): number {
    if (!this.initialized) {
      this.initialize()
    }
    return this.volume
  }
}

export default AudioManager.getInstance()
