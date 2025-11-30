import { createContext, useContext, ReactNode } from 'react'
import { notification } from 'antd'
import type { NotificationPlacement } from 'antd/es/notification/interface'
import {
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    WarningOutlined,
    InfoCircleOutlined
} from '@ant-design/icons'
import AudioManager from '../utils/AudioManager'

type NotificationType = 'success' | 'error' | 'warning' | 'info'

interface NotificationOptions {
    message: string
    description?: string
    duration?: number
    placement?: NotificationPlacement
    persistent?: boolean
}

interface NotificationContextType {
    showSuccess: (options: NotificationOptions) => void
    showError: (options: NotificationOptions) => void
    showWarning: (options: NotificationOptions) => void
    showInfo: (options: NotificationOptions) => void
    showCapacityAlert: (percentage: number, available: number, total: number) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotification = () => {
    const context = useContext(NotificationContext)
    if (!context) {
        throw new Error('useNotification must be used within NotificationProvider')
    }
    return context
}

interface NotificationProviderProps {
    children: ReactNode
}

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
    const [api, contextHolder] = notification.useNotification()

    const showNotification = (
        type: NotificationType,
        options: NotificationOptions
    ) => {
        const icons = {
            success: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
            error: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
            warning: <WarningOutlined style={{ color: '#faad14' }} />,
            info: <InfoCircleOutlined style={{ color: '#1890ff' }} />
        }

        // Reproducir sonido correspondiente
        switch (type) {
            case 'success':
                AudioManager.playSuccess()
                break
            case 'error':
                AudioManager.playError()
                break
            case 'warning':
                AudioManager.playWarning()
                break
            case 'info':
                AudioManager.playInfo()
                break
        }

        api[type]({
            message: options.message,
            description: options.description,
            placement: options.placement || 'topRight',
            duration: options.persistent ? 0 : (options.duration || 4.5),
            icon: icons[type]
        })
    }

    const showSuccess = (options: NotificationOptions) => {
        showNotification('success', options)
    }

    const showError = (options: NotificationOptions) => {
        showNotification('error', options)
    }

    const showWarning = (options: NotificationOptions) => {
        showNotification('warning', options)
    }

    const showInfo = (options: NotificationOptions) => {
        showNotification('info', options)
    }

    const showCapacityAlert = (percentage: number, available: number, total: number) => {
        if (percentage >= 100) {
            // Native notification for critical alert
            window.api.showNativeNotification(
                '⚠️ PARQUEADERO LLENO',
                `Capacidad máxima alcanzada (${total} vehículos). No se pueden registrar nuevas entradas.`,
                'critical'
            ).catch(err => console.error('Error showing native notification:', err))

            showError({
                message: '⚠️ PARQUEADERO LLENO',
                description: `Capacidad máxima alcanzada (${total} vehículos). No se pueden registrar nuevas entradas.`,
                persistent: true,
                placement: 'top'
            })
        } else if (percentage >= 90) {
            // Native notification for high capacity
            window.api.showNativeNotification(
                '⚠️ CAPACIDAD CRÍTICA',
                `Solo quedan ${available} espacios disponibles de ${total}. El parqueadero está al ${percentage}% de capacidad.`,
                'normal'
            ).catch(err => console.error('Error showing native notification:', err))

            showWarning({
                message: '⚠️ CAPACIDAD CRÍTICA',
                description: `Solo quedan ${available} espacios disponibles de ${total}. El parqueadero está al ${percentage}% de capacidad.`,
                duration: 8,
                placement: 'topRight'
            })
        } else if (percentage >= 80) {
            showWarning({
                message: '⚠️ PARQUEADERO CASI LLENO',
                description: `Quedan ${available} espacios disponibles de ${total}. Ocupación: ${percentage}%`,
                duration: 6,
                placement: 'topRight'
            })
        }
    }

    return (
        <NotificationContext.Provider
            value={{
                showSuccess,
                showError,
                showWarning,
                showInfo,
                showCapacityAlert
            }}
        >
            {contextHolder}
            {children}
        </NotificationContext.Provider>
    )
}
