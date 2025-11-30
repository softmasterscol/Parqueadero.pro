import React, { useState, useEffect, useCallback } from 'react'
import { Card, Space, Button, Table, Tag, message, Tabs, DatePicker, Row, Col, Statistic } from 'antd'
import { ReloadOutlined, FileExcelOutlined, FilePdfOutlined, UserOutlined, ClockCircleOutlined, CarOutlined, BarChartOutlined } from '@ant-design/icons'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'
import dayjs from 'dayjs'
import { RegistroCompleto } from '../../../shared/types'

const { RangePicker } = DatePicker

const Reports = () => {
  const [registros, setRegistros] = useState<RegistroCompleto[]>([])
  const [reporteOperador, setReporteOperador] = useState<any[]>([])
  const [actividadHoras, setActividadHoras] = useState<any[]>([])
  const [vehiculosFrecuentes, setVehiculosFrecuentes] = useState<any[]>([])
  const [comparativoMensual, setComparativoMensual] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [fechas, setFechas] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('month')
  ])
  const [messageApi, contextHolder] = message.useMessage()

  const cargarDatos = useCallback(async () => {
    setLoading(true)
    try {
      const fInicio = fechas[0].format('YYYY-MM-DD')
      const fFin = fechas[1].format('YYYY-MM-DD')

      const [regs, opData, actData, freqData, mensData] = await Promise.all([
        window.api.getTodosRegistros(fInicio, fFin),
        window.api.getReporteOperador(fInicio, fFin),
        window.api.getActividadHoras(fInicio, fFin),
        window.api.getVehiculosFrecuentes(),
        window.api.getComparativoMensual()
      ])

      setRegistros(regs)
      setReporteOperador(opData)
      setActividadHoras(actData)
      setVehiculosFrecuentes(freqData)
      setComparativoMensual(mensData)
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error al cargar datos: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }, [fechas, messageApi])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message
    }
    return String(error)
  }

  const handleExportExcel = async () => {
    messageApi.loading({ content: 'Exportando a Excel...', key: 'export' })
    try {
      const res = await window.api.exportarExcel(registros)
      if (res.success) {
        messageApi.success({ content: res.message, key: 'export', duration: 5 })
      } else {
        messageApi.error({ content: res.message, key: 'export' })
      }
    } catch (err) {
      messageApi.error({ content: getErrorMessage(err), key: 'export' })
    }
  }

  const handleExportPDF = async () => {
    messageApi.loading({ content: 'Exportando a PDF...', key: 'export' })
    try {
      const res = await window.api.exportarPDF(registros)
      if (res.success) {
        messageApi.success({ content: res.message, key: 'export', duration: 5 })
      } else {
        messageApi.error({ content: res.message, key: 'export' })
      }
    } catch (err) {
      messageApi.error({ content: getErrorMessage(err), key: 'export' })
    }
  }

  const columns = [
    { title: 'Placa', dataIndex: 'placa', key: 'placa' },
    { title: 'Tipo', dataIndex: 'tipo_nombre', key: 'tipo_nombre' },
    {
      title: 'Entrada',
      dataIndex: 'hora_entrada',
      key: 'hora_entrada',
      render: (text: string) => new Date(text).toLocaleString()
    },
    {
      title: 'Salida',
      dataIndex: 'hora_salida',
      key: 'hora_salida',
      render: (text: string) => (text ? new Date(text).toLocaleString() : 'N/A')
    },
    {
      title: 'Total',
      dataIndex: 'total_pagado',
      key: 'total_pagado',
      render: (val: number | null) => (val != null ? `$${val}` : 'N/A')
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      key: 'estado',
      render: (estado: string) => <Tag color={estado === 'DENTRO' ? 'blue' : 'green'}>{estado}</Tag>
    }
  ]

  return (
    <Card title="Reportes y Estadísticas">
      {contextHolder}
      <Space style={{ marginBottom: 16 }}>
        <RangePicker
          value={fechas}
          onChange={(dates) => {
            if (dates && dates[0] && dates[1]) {
              setFechas([dates[0], dates[1]])
            }
          }}
          allowClear={false}
        />
        <Button icon={<ReloadOutlined />} onClick={cargarDatos} loading={loading}>
          Refrescar
        </Button>
        <Button
          icon={<FileExcelOutlined />}
          onClick={handleExportExcel}
          style={{ background: '#28a745', color: 'white' }}
        >
          Exportar a Excel
        </Button>
        <Button
          icon={<FilePdfOutlined />}
          onClick={handleExportPDF}
          style={{ background: '#dc3545', color: 'white' }}
        >
          Exportar a PDF
        </Button>
      </Space>

      <Tabs
        defaultActiveKey="1"
        type="card"
        items={[
          {
            key: '1',
            label: 'Registros Detallados',
            children: (
              <Table
                columns={columns}
                dataSource={registros}
                rowKey="id"
                loading={loading}
                scroll={{ x: true }}
                pagination={{ pageSize: 10 }}
              />
            )
          },
          {
            key: '2',
            label: (
              <span>
                <UserOutlined /> Por Operador
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                <Col span={24}>
                  <div style={{ height: 400, width: '100%' }}>
                    <ResponsiveContainer>
                      <BarChart data={reporteOperador}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="operador" />
                        <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
                        <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
                        <Tooltip />
                        <Legend />
                        <Bar yAxisId="left" dataKey="total_recaudado" name="Recaudado ($)" fill="#8884d8" />
                        <Bar yAxisId="right" dataKey="total_tickets" name="Tickets" fill="#82ca9d" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Col>
                <Col span={24}>
                  <Table
                    dataSource={reporteOperador}
                    rowKey="operador"
                    pagination={false}
                    columns={[
                      { title: 'Operador', dataIndex: 'operador' },
                      { title: 'Tickets Atendidos', dataIndex: 'total_tickets' },
                      {
                        title: 'Total Recaudado',
                        dataIndex: 'total_recaudado',
                        render: (val) => `$${val?.toLocaleString()}`
                      }
                    ]}
                  />
                </Col>
              </Row>
            )
          },
          {
            key: '3',
            label: (
              <span>
                <ClockCircleOutlined /> Actividad por Hora
              </span>
            ),
            children: (
              <div style={{ height: 400, width: '100%' }}>
                <ResponsiveContainer>
                  <AreaChart data={actividadHoras}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hora" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="entradas" name="Entradas" stackId="1" stroke="#8884d8" fill="#8884d8" />
                    <Area type="monotone" dataKey="salidas" name="Salidas" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
                  </AreaChart>
                </ResponsiveContainer>
                <p style={{ textAlign: 'center', marginTop: 10, color: '#666' }}>
                  Promedio de actividad por hora del día en el rango de fechas seleccionado.
                </p>
              </div>
            )
          },
          {
            key: '4',
            label: (
              <span>
                <CarOutlined /> Vehículos Frecuentes
              </span>
            ),
            children: (
              <Table
                dataSource={vehiculosFrecuentes}
                rowKey="placa"
                columns={[
                  {
                    title: 'Placa',
                    dataIndex: 'placa',
                    render: (text) => <Tag color="blue" style={{ fontSize: 14 }}>{text}</Tag>
                  },
                  { title: 'Visitas Totales', dataIndex: 'visitas', sorter: (a, b) => a.visitas - b.visitas },
                  {
                    title: 'Última Visita',
                    dataIndex: 'ultima_visita',
                    render: (val) => new Date(val).toLocaleString()
                  }
                ]}
              />
            )
          },
          {
            key: '5',
            label: (
              <span>
                <BarChartOutlined /> Comparativo Mensual
              </span>
            ),
            children: (
              <div style={{ height: 400, width: '100%' }}>
                <ResponsiveContainer>
                  <BarChart data={comparativoMensual}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                    <Legend />
                    <Bar dataKey="total" name="Ingresos ($)" fill="#1890ff" />
                  </BarChart>
                </ResponsiveContainer>
                <p style={{ textAlign: 'center', marginTop: 10, color: '#666' }}>
                  Ingresos totales de los últimos 12 meses.
                </p>
              </div>
            )
          }
        ]}
      />
    </Card>
  )
}

export default Reports
