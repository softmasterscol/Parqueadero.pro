import React, { useState, useEffect, useCallback } from 'react'
import { Row, Col, Card, Statistic, message, Progress, Table, Tag, List, Typography, Space } from 'antd'
import { CarOutlined, DollarOutlined, LoginOutlined, LogoutOutlined, RiseOutlined } from '@ant-design/icons'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { ReporteDiario, EstadoOcupacion } from '../../../shared/types'
import dayjs from 'dayjs'

const { Title, Text } = Typography

const Dashboard = () => {
  const [ocupacion, setOcupacion] = useState<EstadoOcupacion | null>(null)
  const [reporteSemanal, setReporteSemanal] = useState<ReporteDiario[]>([])
  const [actividadHoy, setActividadHoy] = useState({ entradas: 0, salidas: 0 })
  const [ingresosHoy, setIngresosHoy] = useState(0)
  const [vehiculosFrecuentes, setVehiculosFrecuentes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [messageApi, contextHolder] = message.useMessage()

  const cargarDatos = useCallback(async () => {
    setLoading(true)
    try {
      const hoy = dayjs().format('YYYY-MM-DD')

      // 1. Estado de Ocupación
      const estado = await window.api.getEstadoOcupacion()
      setOcupacion(estado)

      // 2. Reporte Semanal (Ingresos)
      const reporte = await window.api.getReporteSemanal()
      setReporteSemanal(completarDias(reporte))

      // 3. Actividad de Hoy (Entradas/Salidas)
      // Reutilizamos getActividadHoras filtrando por hoy
      const actividad = await window.api.getActividadHoras(hoy, hoy)
      const totalEntradas = actividad.reduce((acc: number, curr: any) => acc + curr.entradas, 0)
      const totalSalidas = actividad.reduce((acc: number, curr: any) => acc + curr.salidas, 0)
      setActividadHoy({ entradas: totalEntradas, salidas: totalSalidas })

      // 4. Ingresos de Hoy (del reporte semanal si incluye hoy, o cálculo aparte)
      // Buscamos en el reporte semanal el día de hoy
      const diaHoy = reporte.find((d: any) => d.fecha === hoy)
      setIngresosHoy(diaHoy ? diaHoy.total : 0)

      // 5. Vehículos Frecuentes (Top 5)
      const frecuentes = await window.api.getVehiculosFrecuentes()
      setVehiculosFrecuentes(frecuentes.slice(0, 5))

    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error al cargar dashboard: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }, [messageApi])

  useEffect(() => {
    cargarDatos()
    // Polling cada 30 segundos para mantener actualizado
    const interval = setInterval(cargarDatos, 30000)
    return () => clearInterval(interval)
  }, [cargarDatos])

  const completarDias = (data: ReporteDiario[]) => {
    const datosMapa = new Map(data.map((d) => [d.fecha, d]))
    const hoy = new Date()
    const ultimos7Dias: ReporteDiario[] = []

    for (let i = 6; i >= 0; i--) {
      const fecha = new Date(hoy)
      fecha.setDate(hoy.getDate() - i)
      const fechaStr = fecha.toISOString().split('T')[0]

      if (datosMapa.has(fechaStr)) {
        ultimos7Dias.push(datosMapa.get(fechaStr)!)
      } else {
        ultimos7Dias.push({ fecha: fechaStr, total: 0 })
      }
    }
    return ultimos7Dias
  }

  const getColorOcupacion = (porcentaje: number) => {
    if (porcentaje >= 90) return '#ff4d4f' // Rojo
    if (porcentaje >= 70) return '#faad14' // Naranja
    return '#52c41a' // Verde
  }

  return (
    <div style={{ padding: '10px' }}>
      {contextHolder}
      <Title level={2} style={{ marginBottom: 20 }}>Dashboard General</Title>

      {/* Métricas Principales */}
      <Row gutter={[16, 16]}>
        {/* Tarjeta de Ocupación */}
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading} hoverable>
            <Statistic
              title="Ocupación Actual"
              value={ocupacion?.vehiculosDentro || 0}
              suffix={`/ ${ocupacion?.capacidadMaxima || 0}`}
              prefix={<CarOutlined />}
              valueStyle={{ color: getColorOcupacion(ocupacion?.porcentaje || 0) }}
            />
            <Progress
              percent={ocupacion?.porcentaje || 0}
              status={ocupacion?.porcentaje && ocupacion.porcentaje >= 90 ? 'exception' : 'active'}
              strokeColor={getColorOcupacion(ocupacion?.porcentaje || 0)}
              showInfo={false}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#888' }}>
              {ocupacion?.espaciosDisponibles} espacios disponibles
            </div>
          </Card>
        </Col>

        {/* Entradas Hoy */}
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading} hoverable>
            <Statistic
              title="Entradas Hoy"
              value={actividadHoy.entradas}
              prefix={<LoginOutlined style={{ color: '#1890ff' }} />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>Vehículos ingresados</Text>
          </Card>
        </Col>

        {/* Salidas Hoy */}
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading} hoverable>
            <Statistic
              title="Salidas Hoy"
              value={actividadHoy.salidas}
              prefix={<LogoutOutlined style={{ color: '#52c41a' }} />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>Vehículos salieron</Text>
          </Card>
        </Col>

        {/* Ingresos Hoy */}
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading} hoverable>
            <Statistic
              title="Ingresos Hoy"
              value={ingresosHoy}
              precision={2}
              prefix={<DollarOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#3f8600' }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>Recaudado hoy</Text>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        {/* Gráfico de Ingresos Semanales */}
        <Col xs={24} lg={16}>
          <Card title={<><RiseOutlined /> Tendencia de Ingresos (Últimos 7 días)</>} loading={loading}>
            <div style={{ height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reporteSemanal}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="fecha"
                    tickFormatter={(val) => dayjs(val).format('DD/MM')}
                  />
                  <YAxis />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toLocaleString()}`, 'Ingresos']}
                    labelFormatter={(label) => dayjs(label).format('dddd, D MMMM YYYY')}
                  />
                  <Bar dataKey="total" fill="#1890ff" radius={[4, 4, 0, 0]} name="Ingresos" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* Top Vehículos Frecuentes */}
        <Col xs={24} lg={8}>
          <Card title="Top 5 Vehículos Frecuentes" loading={loading}>
            <List
              itemLayout="horizontal"
              dataSource={vehiculosFrecuentes}
              renderItem={(item, index) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <div style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: index < 3 ? '#faad14' : '#f0f0f0',
                        color: index < 3 ? '#fff' : '#000',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold'
                      }}>
                        {index + 1}
                      </div>
                    }
                    title={<Tag color="blue" style={{ fontSize: 14 }}>{item.placa}</Tag>}
                    description={
                      <Space size="small">
                        <Text type="secondary">{item.visitas} visitas</Text>
                        <Text type="secondary" style={{ fontSize: 10 }}>
                          (Últ: {dayjs(item.ultima_visita).format('DD/MM')})
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Row style={{ marginTop: 30, textAlign: 'center' }}>
        <Col span={24}>
          <Text type="secondary">Desarrollado por SoftmastersCol - Ing. Jorge Rincón</Text>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
