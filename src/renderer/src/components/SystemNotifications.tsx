/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useCallback } from 'react'
import { Card, List, Badge, Tag, Typography, Space, Button, Empty, Divider, message } from 'antd'
import {
    BellOutlined,
    CheckCircleOutlined,
    WarningOutlined,
    InfoCircleOutlined,
    CloseCircleOutlined,
    DeleteOutlined,
    CheckOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/es'
import { useTheme } from '../contexts/ThemeContext'

dayjs.extend(relativeTime)
dayjs.locale('es')

const { Title, Text } = Typography

interface Notification {
    id: number
    tipo: 'success' | 'warning' | 'info' | 'error'
    titulo: string
    mensaje: string
    fecha: string
    leida: boolean
}

const SystemNotifications = () => {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [loading, setLoading] = useState(true)
    const [messageApi, contextHolder] = message.useMessage()
    const { theme } = useTheme()

    const cargarNotificaciones = useCallback(async () => {
        setLoading(true)
        try {
            // Simulated notifications - In production, these would come from the database
            const mockNotifications: Notification[] = [
                {
                    id: 1,
                    tipo: 'warning',
                    titulo: 'Capacidad Alta',
                    mensaje: 'El parqueadero está al 85% de su capacidad. Considere alertar a los clientes.',
                    fecha: dayjs().subtract(5, 'minutes').toISOString(),
                    leida: false
                },
                {
                    id: 2,
                    tipo: 'success',
                    titulo: 'Turno Cerrado',
                    mensaje: 'El turno del día anterior se cerró exitosamente. Total recaudado: $450,000',
                    fecha: dayjs().subtract(1, 'hour').toISOString(),
                    leida: false
                },
                {
                    id: 3,
                    tipo: 'info',
                    titulo: 'Vehículo Frecuente',
                    mensaje: 'El vehículo ABC-123 ha completado su visita número 50.',
                    fecha: dayjs().subtract(2, 'hours').toISOString(),
                    leida: true
                },
                {
                    id: 4,
                    tipo: 'error',
                    titulo: 'Error de Impresión',
                    mensaje: 'No se pudo imprimir el ticket para el vehículo XYZ-789. Verifique la impresora.',
                    fecha: dayjs().subtract(3, 'hours').toISOString(),
                    leida: true
                },
                {
                    id: 5,
                    tipo: 'info',
                    titulo: 'Backup Automático',
                    mensaje: 'Se realizó un respaldo automático de la base de datos exitosamente.',
                    fecha: dayjs().subtract(1, 'day').toISOString(),
                    leida: true
                },
                {
                    id: 6,
                    tipo: 'warning',
                    titulo: 'Vehículo con Estadía Prolongada',
                    mensaje: 'El vehículo DEF-456 lleva más de 12 horas en el parqueadero.',
                    fecha: dayjs().subtract(6, 'hours').toISOString(),
                    leida: false
                }
            ]

            await new Promise(resolve => setTimeout(resolve, 300))
            setNotifications(mockNotifications)
        } catch (err: unknown) {
            const error = err as Error
            messageApi.error(`Error al cargar notificaciones: ${error.message}`)
        } finally {
            setLoading(false)
        }
    }, [messageApi])

    useEffect(() => {
        cargarNotificaciones()
    }, [cargarNotificaciones])

    const marcarComoLeida = (id: number) => {
        setNotifications(prev =>
            prev.map(notif =>
                notif.id === id ? { ...notif, leida: true } : notif
            )
        )
        messageApi.success('Notificación marcada como leída')
    }

    const eliminarNotificacion = (id: number) => {
        setNotifications(prev => prev.filter(notif => notif.id !== id))
        messageApi.success('Notificación eliminada')
    }

    const marcarTodasComoLeidas = () => {
        setNotifications(prev =>
            prev.map(notif => ({ ...notif, leida: true }))
        )
        messageApi.success('Todas las notificaciones marcadas como leídas')
    }

    const getIcon = (tipo: string) => {
        switch (tipo) {
            case 'success':
                return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 24 }} />
            case 'warning':
                return <WarningOutlined style={{ color: '#faad14', fontSize: 24 }} />
            case 'error':
                return <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 24 }} />
            case 'info':
            default:
                return <InfoCircleOutlined style={{ color: '#1890ff', fontSize: 24 }} />
        }
    }

    const getTagColor = (tipo: string) => {
        switch (tipo) {
            case 'success':
                return 'success'
            case 'warning':
                return 'warning'
            case 'error':
                return 'error'
            case 'info':
            default:
                return 'processing'
        }
    }

    const notificacionesNoLeidas = notifications.filter(n => !n.leida).length

    return (
        <div style={{ padding: '10px' }}>
            {contextHolder}
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Title level={2} style={{ marginBottom: 0 }}>
                        <BellOutlined /> Notificaciones del Sistema
                        {notificacionesNoLeidas > 0 && (
                            <Badge
                                count={notificacionesNoLeidas}
                                style={{ marginLeft: 16 }}
                                showZero={false}
                            />
                        )}
                    </Title>
                    {notificacionesNoLeidas > 0 && (
                        <Button
                            type="primary"
                            icon={<CheckOutlined />}
                            onClick={marcarTodasComoLeidas}
                        >
                            Marcar todas como leídas
                        </Button>
                    )}
                </div>

                <Card>
                    {notifications.length === 0 ? (
                        <Empty description="No hay notificaciones" />
                    ) : (
                        <List
                            loading={loading}
                            itemLayout="horizontal"
                            dataSource={notifications}
                            renderItem={(notif) => (
                                <List.Item
                                    style={{
                                        background: notif.leida
                                            ? 'transparent'
                                            : (theme === 'dark' ? '#1f1f1f' : '#f0f5ff'),
                                        padding: '16px',
                                        borderRadius: '8px',
                                        marginBottom: '8px',
                                        opacity: notif.leida ? 0.7 : 1,
                                        border: notif.leida
                                            ? 'none'
                                            : `1px solid ${theme === 'dark' ? '#434343' : '#d9d9d9'}`
                                    }}
                                    actions={[
                                        !notif.leida && (
                                            <Button
                                                type="link"
                                                icon={<CheckOutlined />}
                                                onClick={() => marcarComoLeida(notif.id)}
                                            >
                                                Marcar leída
                                            </Button>
                                        ),
                                        <Button
                                            type="link"
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={() => eliminarNotificacion(notif.id)}
                                        >
                                            Eliminar
                                        </Button>
                                    ].filter(Boolean)}
                                >
                                    <List.Item.Meta
                                        avatar={getIcon(notif.tipo)}
                                        title={
                                            <Space>
                                                <Text strong style={{ fontSize: 16 }}>
                                                    {notif.titulo}
                                                </Text>
                                                <Tag color={getTagColor(notif.tipo)}>
                                                    {notif.tipo.toUpperCase()}
                                                </Tag>
                                                {!notif.leida && <Badge status="processing" text="Nueva" />}
                                            </Space>
                                        }
                                        description={
                                            <Space direction="vertical" size={4}>
                                                <Text>{notif.mensaje}</Text>
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    {dayjs(notif.fecha).fromNow()}
                                                </Text>
                                            </Space>
                                        }
                                    />
                                </List.Item>
                            )}
                        />
                    )}
                </Card>

                <Divider />

                <Card title="Configuración de Notificaciones" size="small">
                    <Space direction="vertical" style={{ width: '100%' }}>
                        <Text type="secondary">
                            Las notificaciones se generan automáticamente para eventos importantes del sistema:
                        </Text>
                        <ul style={{ paddingLeft: 20 }}>
                            <li>Capacidad del parqueadero superior al 80%</li>
                            <li>Vehículos con estadía prolongada (más de 12 horas)</li>
                            <li>Errores en impresión de tickets</li>
                            <li>Cierre de turnos y respaldos automáticos</li>
                            <li>Vehículos frecuentes alcanzando hitos</li>
                        </ul>
                    </Space>
                </Card>
            </Space>
        </div>
    )
}

export default SystemNotifications
