import { useEffect, useCallback } from 'react'

export interface KeyboardShortcut {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  action: () => void
  description: string
  category?: string
}

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[], enabled = true) => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return

      // Ignorar atajos si el usuario está escribiendo en un input/textarea
      const target = event.target as HTMLElement
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable

      for (const shortcut of shortcuts) {
        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase()
        const ctrlMatch = shortcut.ctrl
          ? event.ctrlKey || event.metaKey
          : !event.ctrlKey && !event.metaKey
        const altMatch = shortcut.alt ? event.altKey : !event.altKey
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey

        if (keyMatch && ctrlMatch && altMatch && shiftMatch) {
          // Si estamos en un input, solo permitir atajos con modificadores o teclas especiales
          if (isInput) {
            const isModifierShortcut = shortcut.ctrl || shortcut.alt
            const isFunctionKey = shortcut.key.length > 1 && shortcut.key.startsWith('F')
            const isEscape = shortcut.key === 'Escape'

            if (!isModifierShortcut && !isFunctionKey && !isEscape) {
              continue
            }
          }

          event.preventDefault()
          event.stopPropagation()
          shortcut.action()
          break
        }
      }
    },
    [shortcuts, enabled]
  )

  useEffect(() => {
    if (!enabled) return

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown, enabled])
}

// Hook para obtener la representación visual de un atajo
export const getShortcutDisplay = (shortcut: KeyboardShortcut): string => {
  const parts: string[] = []
  
  if (shortcut.ctrl) parts.push('Ctrl')
  if (shortcut.alt) parts.push('Alt')
  if (shortcut.shift) parts.push('Shift')
  
  // Formatear la tecla principal
  let keyDisplay = shortcut.key.toUpperCase()
  if (shortcut.key.startsWith('F') && shortcut.key.length <= 3) {
    keyDisplay = shortcut.key.toUpperCase() // F1, F2, etc.
  } else if (shortcut.key === 'Escape') {
    keyDisplay = 'Esc'
  } else if (shortcut.key === ' ') {
    keyDisplay = 'Space'
  }
  
  parts.push(keyDisplay)
  
  return parts.join(' + ')
}
