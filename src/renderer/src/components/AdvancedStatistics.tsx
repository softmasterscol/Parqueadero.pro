/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useCallback } from 'react'
import { Card, Row, Col, Statistic, Table, Tag, Typography, Progress, message, Divider, Button } from 'antd'
import {
    DollarOutlined,
    ClockCircleOutlined,
    CarOutlined,
    TrophyOutlined,
    CalendarOutlined,
    RiseOutlined,
    ThunderboltOutlined,
    ReloadOutlined
} from '@ant-design/icons'
import { LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import dayjs from 'dayjs'
import { EstadisticasAvanzadas } from '../../../shared/types'

const { Title, Text } = Typography

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

const AdvancedStatistics = () => {
    const [loading, setLoading] = useState(true)
    const [stats, setStats] = useState<EstadisticasAvanzadas | null>(null)
    const [messageApi, contextHolder] = message.useMessage()

    const cargarEstadisticas = useCallback(async () => {
        setLoading(true)
        try {
            console.log('Cargando estadísticas...')
            const data = await window.api.getAdvancedStats()
            console.log('Estadísticas recibidas:', data)
            setStats(data)
        } catch (err: unknown) {
            console.error('Error cargando estadísticas:', err)
            const error = err as Error
            messageApi.error(`Error al cargar estadísticas: ${error.message}`)
        } finally {
            setLoading(false)
        }
    }, [messageApi])

    useEffect(() => {
        cargarEstadisticas()
    }, [cargarEstadisticas])

    // Valores por defecto para evitar errores de renderizado si stats es null
    const defaultStats: EstadisticasAvanzadas = {
        tiempoPromedioEstadia: 0,
        ingresoPromedioPorVehiculo: 0,
        tasaOcupacionPromedio: 0,
        horasPico: [],
        distribucionTipoVehiculo: [],
        tendenciaSemanal: [],
        comparativasMensuales: []
    }

    const displayStats = stats || defaultStats

    const formatCurrency = (value: number) => `$${value.toLocaleString('es-CO')}`

    return (
        <div style={{ padding: '10px' }}>
            {contextHolder}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Title level={2} style={{ margin: 0 }}>
                    <ThunderboltOutlined /> Estadísticas Avanzadas
                </Title>
                <Button
                    icon={<ReloadOutlined />}
                    onClick={cargarEstadisticas}
                    loading={loading}
                >
                    Actualizar
                </Button>
            </div>

            {/* KPIs Principales */}
            <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} md={6}>
                    <Card loading={loading} hoverable>
                        <Statistic
                            title="Tiempo Promedio de Estadía"
                            value={displayStats.tiempoPromedioEstadia}
                            precision={1}
                            suffix="hrs"
                            prefix={<ClockCircleOutlined style={{ color: '#1890ff' }} />}
                            valueStyle={{ color: '#1890ff' }}
                        />
                        <Text type="secondary" style={{ fontSize: 12 }}>Por vehículo</Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} md={6}>
                    <Card loading={loading} hoverable>
                        <Statistic
                            title="Ingreso Promedio"
                            value={displayStats.ingresoPromedioPorVehiculo}
                            prefix={<DollarOutlined style={{ color: '#52c41a' }} />}
                            valueStyle={{ color: '#52c41a' }}
                            formatter={(value) => formatCurrency(Number(value))}
                        />
                        <Text type="secondary" style={{ fontSize: 12 }}>Por vehículo</Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} md={6}>
                    <Card loading={loading} hoverable>
                        <Statistic
                            title="Tasa de Ocupación"
                            value={displayStats.tasaOcupacionPromedio}
                            suffix="%"
                            prefix={<CarOutlined style={{ color: '#faad14' }} />}
                            valueStyle={{ color: '#faad14' }}
                        />
                        <Progress
                            percent={displayStats.tasaOcupacionPromedio}
                            strokeColor="#faad14"
                            showInfo={false}
                            style={{ marginTop: 8 }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} md={6}>
                    <Card loading={loading} hoverable>
                        <Statistic
                            title="Hora Pico del Día"
                            value={displayStats.horasPico[0]?.hora || 'N/A'}
                            prefix={<TrophyOutlined style={{ color: '#ff4d4f' }} />}
                            valueStyle={{ color: '#ff4d4f', fontSize: 24 }}
                        />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            {displayStats.horasPico[0]?.cantidad || 0} vehículos
                        </Text>
                    </Card>
                </Col>
            </Row>

            <Divider />

            {/* Gráficos de Análisis */}
            <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                {/* Tendencia Semanal */}
                <Col xs={24} lg={12}>
                    <Card title={<><RiseOutlined /> Tendencia Semanal</>} loading={loading}>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={displayStats.tendenciaSemanal}>
                                <defs>
                                    <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#1890ff" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#1890ff" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="dia" />
                                <YAxis />
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Legend />
                                <Area
                                    type="monotone"
                                    dataKey="ingresos"
                                    stroke="#1890ff"
                                    fillOpacity={1}
                                    fill="url(#colorIngresos)"
                                    name="Ingresos"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </Card>
                </Col>

                {/* Distribución por Tipo de Vehículo */}
                <Col xs={24} lg={12}>
                    <Card title="Distribución por Tipo de Vehículo" loading={loading}>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={displayStats.distribucionTipoVehiculo}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ tipo, porcentaje }) => `${tipo}: ${porcentaje}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="cantidad"
                                >
                                    {displayStats.distribucionTipoVehiculo.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Card>
                </Col>
            </Row>

            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {/* Horas Pico */}
                <Col xs={24} lg={12}>
                    <Card title="Horas Pico de Actividad" loading={loading}>
                        <Table
                            dataSource={displayStats.horasPico}
                            pagination={false}
                            size="small"
                            columns={[
                                {
                                    title: 'Hora',
                                    dataIndex: 'hora',
                                    key: 'hora',
                                    render: (hora) => <Tag color="blue">{hora}</Tag>
                                },
                                {
                                    title: 'Vehículos',
                                    dataIndex: 'cantidad',
                                    key: 'cantidad',
                                    render: (cantidad) => <strong>{cantidad}</strong>
                                },
                                {
                                    title: 'Nivel',
                                    key: 'nivel',
                                    render: (_, record) => {
                                        const max = Math.max(...displayStats.horasPico.map(h => h.cantidad))
                                        const percent = max > 0 ? (record.cantidad / max) * 100 : 0
                                        return (
                                            <Progress
                                                percent={percent}
                                                showInfo={false}
                                                strokeColor={percent > 80 ? '#ff4d4f' : percent > 60 ? '#faad14' : '#52c41a'}
                                            />
                                        )
                                    }
                                }
                            ]}
                        />
                    </Card>
                </Col>

                {/* Comparativa Mensual */}
                <Col xs={24} lg={12}>
                    <Card title={<><CalendarOutlined /> Comparativa Mensual</>} loading={loading}>
                        <ResponsiveContainer width="100%" height={250}>
                            <LineChart data={displayStats.comparativasMensuales}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="mes" />
                                <YAxis />
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="ingresos"
                                    stroke="#52c41a"
                                    strokeWidth={2}
                                    name="Ingresos Mensuales"
                                    dot={{ fill: '#52c41a', r: 5 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </Card>
                </Col>
            </Row>

            <Row style={{ marginTop: 30, textAlign: 'center' }}>
                <Col span={24}>
                    <Text type="secondary">
                        Última actualización: {dayjs().format('DD/MM/YYYY HH:mm:ss')}
                    </Text>
                </Col>
            </Row>
        </div>
    )
}

export default AdvancedStatistics
