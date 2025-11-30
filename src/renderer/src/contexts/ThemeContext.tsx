import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { ConfigProvider, theme as antdTheme } from 'antd'
import { lightTheme, darkTheme } from '../styles/themes'

type ThemeMode = 'light' | 'dark'

interface ThemeContextType {
    theme: ThemeMode
    toggleTheme: () => void
    setTheme: (theme: ThemeMode) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export const useTheme = () => {
    const context = useContext(ThemeContext)
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider')
    }
    return context
}

interface ThemeProviderProps {
    children: ReactNode
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
    const [theme, setThemeState] = useState<ThemeMode>(() => {
        // Cargar tema guardado de localStorage
        const savedTheme = localStorage.getItem('app-theme') as ThemeMode
        return savedTheme || 'light'
    })

    useEffect(() => {
        // Guardar tema en localStorage cuando cambie
        localStorage.setItem('app-theme', theme)

        // Actualizar clase en el body para CSS global si es necesario
        document.body.className = theme === 'dark' ? 'dark-mode' : 'light-mode'
    }, [theme])

    const toggleTheme = () => {
        setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'))
    }

    const setTheme = (newTheme: ThemeMode) => {
        setThemeState(newTheme)
    }

    const currentTheme = theme === 'dark' ? darkTheme : lightTheme

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
            <ConfigProvider
                theme={{
                    ...currentTheme,
                    algorithm: theme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm
                }}
            >
                {children}
            </ConfigProvider>
        </ThemeContext.Provider>
    )
}
