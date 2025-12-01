import React, { useState, useEffect, useCallback } from 'react'
import { Card, Space, Button, Table, Tag, message, Tabs, DatePicker, Row, Col, Statistic } from 'antd'
import { ReloadOutlined, FileExcelOutlined, FilePdfOutlined, UserOutlined, ClockCircleOutlined, CarOutlined, BarChartOutlined, DollarOutlined } from '@ant-design/icons'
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

  // Sales Reports State
  const [ventasDiarias, setVentasDiarias] = useState<any>(null)
  const [ventasMensuales, setVentasMensuales] = useState<any>(null)
  const [fechaDiaria, setFechaDiaria] = useState<dayjs.Dayjs>(dayjs())
  const [fechaMensual, setFechaMensual] = useState<dayjs.Dayjs>(dayjs())
  const [loadingVentas, setLoadingVentas] = useState(false)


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

  // Sales Reports Functions
  const cargarVentasDiarias = async (fecha: dayjs.Dayjs) => {
    setLoadingVentas(true)
    try {
      const fechaStr = fecha.format('YYYY-MM-DD')
      const datos = await window.api.getVentasDiarias(fechaStr)
      setVentasDiarias(datos)
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error al cargar ventas diarias: ${error.message}`)
    } finally {
      setLoadingVentas(false)
    }
  }

  const cargarVentasMensuales = async (fecha: dayjs.Dayjs) => {
    setLoadingVentas(true)
    try {
      const año = fecha.year()
      const mes = fecha.month() + 1
      const datos = await window.api.getVentasMensuales(año, mes)
      setVentasMensuales(datos)
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error al cargar ventas mensuales: ${error.message}`)
    } finally {
      setLoadingVentas(false)
    }
  }

  const handleExportVentasExcel = async (datos: any, tipo: string, fecha: string) => {
    messageApi.loading({ content: 'Exportando ventas a Excel...', key: 'exportVentas' })
    try {
      const res = await window.api.exportarVentasExcel(datos, tipo, fecha)
      if (res.success) {
        messageApi.success({ content: res.message, key: 'exportVentas', duration: 5 })
      } else {
        messageApi.error({ content: res.message, key: 'exportVentas' })
      }
    } catch (err) {
      messageApi.error({ content: getErrorMessage(err), key: 'exportVentas' })
    }
  }

  const handleExportVentasPDF = async (datos: any, tipo: string, fecha: string) => {
    messageApi.loading({ content: 'Exportando ventas a PDF...', key: 'exportVentas' })
    try {
      const res = await window.api.exportarVentasPDF(datos, tipo, fecha)
      if (res.success) {
        messageApi.success({ content: res.message, key: 'exportVentas', duration: 5 })
      } else {
        messageApi.error({ content: res.message, key: 'exportVentas' })
      }
    } catch (err) {
      messageApi.error({ content: getErrorMessage(err), key: 'exportVentas' })
    }
  }

  // Load initial sales data
  useEffect(() => {
    cargarVentasDiarias(fechaDiaria)
    cargarVentasMensuales(fechaMensual)
  }, [])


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
          },
          {
            key: '6',
            label: (
              <span>
                <DollarOutlined /> Ventas Diarias y Mensuales
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                {/* Ventas Diarias Section */}
                <Col span={24}>
                  <Card title="Ventas Diarias" style={{ marginBottom: 16 }}>
                    <Space style={{ marginBottom: 16 }}>
                      <DatePicker
                        value={fechaDiaria}
                        onChange={(date) => {
                          if (date) {
                            setFechaDiaria(date)
                            cargarVentasDiarias(date)
                          }
                        }}
                        format="YYYY-MM-DD"
                        placeholder="Seleccionar fecha"
                      />
                      <Button
                        icon={<FileExcelOutlined />}
                        onClick={() =>
                          ventasDiarias &&
                          handleExportVentasExcel(
                            ventasDiarias,
                            'diario',
                            fechaDiaria.format('YYYY-MM-DD')
                          )
                        }
                        disabled={!ventasDiarias || ventasDiarias.cantidadVehiculos === 0}
                        style={{ background: '#28a745', color: 'white' }}
                      >
                        Exportar Excel
                      </Button>
                      <Button
                        icon={<FilePdfOutlined />}
                        onClick={() =>
                          ventasDiarias &&
                          handleExportVentasPDF(
                            ventasDiarias,
                            'diario',
                            fechaDiaria.format('YYYY-MM-DD')
                          )
                        }
                        disabled={!ventasDiarias || ventasDiarias.cantidadVehiculos === 0}
                        style={{ background: '#dc3545', color: 'white' }}
                      >
                        Exportar PDF
                      </Button>
                    </Space>

                    {loadingVentas ? (
                      <div style={{ textAlign: 'center', padding: 40 }}>Cargando...</div>
                    ) : ventasDiarias ? (
                      <>
                        <Row gutter={16} style={{ marginBottom: 16 }}>
                          <Col span={8}>
                            <Statistic
                              title="Total Recaudado"
                              value={ventasDiarias.totalRecaudado}
                              prefix="$"
                              valueStyle={{ color: '#3f8600' }}
                            />
                          </Col>
                          <Col span={8}>
                            <Statistic
                              title="Vehículos Atendidos"
                              value={ventasDiarias.cantidadVehiculos}
                            />
                          </Col>
                          <Col span={8}>
                            <Statistic
                              title="Promedio por Vehículo"
                              value={
                                ventasDiarias.cantidadVehiculos > 0
                                  ? (
                                    ventasDiarias.totalRecaudado /
                                    ventasDiarias.cantidadVehiculos
                                  ).toFixed(2)
                                  : 0
                              }
                              prefix="$"
                            />
                          </Col>
                        </Row>

                        <Table
                          dataSource={ventasDiarias.desglosePorTipo}
                          rowKey="tipo"
                          pagination={false}
                          columns={[
                            { title: 'Tipo de Vehículo', dataIndex: 'tipo' },
                            { title: 'Cantidad', dataIndex: 'cantidad' },
                            {
                              title: 'Total',
                              dataIndex: 'total',
                              render: (val) => `$${val.toLocaleString()}`
                            }
                          ]}
                        />
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                        Seleccione una fecha para ver las ventas
                      </div>
                    )}
                  </Card>
                </Col>

                {/* Ventas Mensuales Section */}
                <Col span={24}>
                  <Card title="Ventas Mensuales">
                    <Space style={{ marginBottom: 16 }}>
                      <DatePicker
                        value={fechaMensual}
                        onChange={(date) => {
                          if (date) {
                            setFechaMensual(date)
                            cargarVentasMensuales(date)
                          }
                        }}
                        picker="month"
                        format="YYYY-MM"
                        placeholder="Seleccionar mes"
                      />
                      <Button
                        icon={<FileExcelOutlined />}
                        onClick={() =>
                          ventasMensuales &&
                          handleExportVentasExcel(
                            ventasMensuales,
                            'mensual',
                            fechaMensual.format('YYYY-MM')
                          )
                        }
                        disabled={!ventasMensuales || ventasMensuales.cantidadVehiculos === 0}
                        style={{ background: '#28a745', color: 'white' }}
                      >
                        Exportar Excel
                      </Button>
                      <Button
                        icon={<FilePdfOutlined />}
                        onClick={() =>
                          ventasMensuales &&
                          handleExportVentasPDF(
                            ventasMensuales,
                            'mensual',
                            fechaMensual.format('YYYY-MM')
                          )
                        }
                        disabled={!ventasMensuales || ventasMensuales.cantidadVehiculos === 0}
                        style={{ background: '#dc3545', color: 'white' }}
                      >
                        Exportar PDF
                      </Button>
                    </Space>

                    {loadingVentas ? (
                      <div style={{ textAlign: 'center', padding: 40 }}>Cargando...</div>
                    ) : ventasMensuales ? (
                      <>
                        <Row gutter={16} style={{ marginBottom: 16 }}>
                          <Col span={6}>
                            <Statistic
                              title="Total Recaudado"
                              value={ventasMensuales.totalRecaudado}
                              prefix="$"
                              valueStyle={{ color: '#3f8600' }}
                            />
                          </Col>
                          <Col span={6}>
                            <Statistic
                              title="Vehículos Atendidos"
                              value={ventasMensuales.cantidadVehiculos}
                            />
                          </Col>
                          <Col span={6}>
                            <Statistic
                              title="Promedio Diario"
                              value={
                                ventasMensuales.desglosePorDia.length > 0
                                  ? (
                                    ventasMensuales.totalRecaudado /
                                    ventasMensuales.desglosePorDia.length
                                  ).toFixed(2)
                                  : 0
                              }
                              prefix="$"
                            />
                          </Col>
                          <Col span={6}>
                            <Statistic
                              title="Día con Más Ingresos"
                              value={
                                ventasMensuales.desglosePorDia.length > 0
                                  ? Math.max(
                                    ...ventasMensuales.desglosePorDia.map((d: any) => d.total)
                                  ).toLocaleString()
                                  : 0
                              }
                              prefix="$"
                            />
                          </Col>
                        </Row>

                        <div style={{ height: 300, marginBottom: 16 }}>
                          <ResponsiveContainer>
                            <BarChart data={ventasMensuales.desglosePorDia}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="dia" />
                              <YAxis />
                              <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                              <Legend />
                              <Bar dataKey="total" name="Ingresos ($)" fill="#1890ff" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>

                        <Table
                          dataSource={ventasMensuales.desglosePorTipo}
                          rowKey="tipo"
                          pagination={false}
                          columns={[
                            { title: 'Tipo de Vehículo', dataIndex: 'tipo' },
                            { title: 'Cantidad', dataIndex: 'cantidad' },
                            {
                              title: 'Total',
                              dataIndex: 'total',
                              render: (val) => `$${val.toLocaleString()}`
                            }
                          ]}
                        />
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                        Seleccione un mes para ver las ventas
                      </div>
                    )}
                  </Card>
                </Col>
              </Row>
            )
          }
        ]}
      />
    </Card>
  )
}

export default Reports