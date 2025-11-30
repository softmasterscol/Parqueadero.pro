/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react'
import { Typography, Space } from 'antd'
import { ClockCircleOutlined, CalendarOutlined } from '@ant-design/icons'
import { useTheme } from '../contexts/ThemeContext'

const { Text } = Typography

interface LiveClockProps {
    showSeconds?: boolean
    showDate?: boolean
    format24h?: boolean
}

const LiveClock = ({ showSeconds = true, showDate = true, format24h = true }: LiveClockProps) => {
    const [currentTime, setCurrentTime] = useState(new Date())
    const { theme } = useTheme()

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date())
        }, 1000)

        return () => clearInterval(timer)
    }, [])

    const formatTime = (date: Date): string => {
        let hours = date.getHours()
        const minutes = date.getMinutes().toString().padStart(2, '0')
        const seconds = date.getSeconds().toString().padStart(2, '0')

        if (!format24h) {
            const ampm = hours >= 12 ? 'PM' : 'AM'
            hours = hours % 12 || 12
            return showSeconds
                ? `${hours}:${minutes}:${seconds} ${ampm}`
                : `${hours}:${minutes} ${ampm}`
        }

        const hoursStr = hours.toString().padStart(2, '0')
        return showSeconds
            ? `${hoursStr}:${minutes}:${seconds}`
            : `${hoursStr}:${minutes}`
    }

    const formatDate = (date: Date): string => {
        const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
        const months = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ]

        const dayName = days[date.getDay()]
        const day = date.getDate()
        const month = months[date.getMonth()]
        const year = date.getFullYear()

        return `${dayName}, ${day} de ${month} de ${year}`
    }

    // Colores dinámicos según el tema
    const dateColor = theme === 'dark' ? '#bfbfbf' : '#595959'
    const timeColor = theme === 'dark' ? '#ffffff' : '#262626'

    return (
        <Space direction="vertical" size={2} style={{ textAlign: 'right', lineHeight: '1.3' }}>
            {showDate && (
                <Text style={{ fontSize: '13px', color: dateColor, display: 'block' }}>
                    <CalendarOutlined style={{ marginRight: 4 }} />
                    {formatDate(currentTime)}
                </Text>
            )}
            <Text strong style={{ fontSize: '18px', color: timeColor, display: 'block' }}>
                <ClockCircleOutlined style={{ marginRight: 6 }} />
                {formatTime(currentTime)}
            </Text>
        </Space>
    )
}

export default LiveClock
