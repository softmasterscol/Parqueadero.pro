import { useState } from 'react'
import { Card, Input, Table, Statistic, Row, Col, message, Tag, Empty } from 'antd'
import { SearchOutlined, CarOutlined, DollarOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { HistorialVehiculo } from '../../../shared/types'

const VehicleSearch = () => {
    const [placa, setPlaca] = useState('')
    const [historial, setHistorial] = useState<HistorialVehiculo | null>(null)
    const [loading, setLoading] = useState(false)
    const [messageApi, contextHolder] = message.useMessage()

    const buscarVehiculo = async (placaBuscada: string) => {
        if (!placaBuscada || placaBuscada.trim() === '') {
            setHistorial(null)
            return
        }

        setLoading(true)
        try {
            const resultado = await window.api.getHistorialVehiculo(placaBuscada)
            setHistorial(resultado)
            if (resultado.totalVisitas === 0) {
                messageApi.info(`No se encontraron registros para la placa ${placaBuscada.toUpperCase()}`)
            }
        } catch (error: any) {
            messageApi.error(`Error al buscar vehículo: ${error.message}`)
            setHistorial(null)
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = (value: string) => {
        setPlaca(value)
        buscarVehiculo(value)
    }

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 60
        },
        {
            title: 'Tipo',
            dataIndex: 'tipo_nombre',
            key: 'tipo_nombre',
            width: 100
        },
        {
            title: 'Entrada',
            dataIndex: 'hora_entrada',
            key: 'hora_entrada',
            render: (fecha: string) => new Date(fecha).toLocaleString(),
            width: 180
        },
        {
            title: 'Salida',
            dataIndex: 'hora_salida',
            key: 'hora_salida',
            render: (fecha: string | null) => (fecha ? new Date(fecha).toLocaleString() : 'Dentro'),
            width: 180
        },
        {
            title: 'Total Pagado',
            dataIndex: 'total_pagado',
            key: 'total_pagado',
            render: (total: number | null) => (total ? `$${total.toLocaleString()}` : 'N/A'),
            width: 120
        },
        {
            title: 'Estado',
            dataIndex: 'estado',
            key: 'estado',
            render: (estado: string) => {
                const color = estado === 'DENTRO' ? 'green' : 'blue'
                return <Tag color={color}>{estado}</Tag>
            },
            width: 100
        }
    ]

    return (
        <>
            {contextHolder}
            <Card title="Búsqueda de Vehículos">
                <Input
                    size="large"
                    placeholder="Ingrese la placa del vehículo (ej: ABC123)"
                    prefix={<SearchOutlined />}
                    value={placa}
                    onChange={(e) => handleSearch(e.target.value.toUpperCase())}
                    style={{ marginBottom: 24, textTransform: 'uppercase' }}
                    allowClear
                />

                {historial && historial.totalVisitas > 0 && (
                    <>
                        <Row gutter={16} style={{ marginBottom: 24 }}>
                            <Col span={6}>
                                <Card>
                                    <Statistic
                                        title="Total Visitas"
                                        value={historial.totalVisitas}
                                        prefix={<CarOutlined />}
                                        valueStyle={{ color: '#3f8600' }}
                                    />
                                </Card>
                            </Col>
                            <Col span={6}>
                                <Card>
                                    <Statistic
                                        title="Total Pagado"
                                        value={historial.totalPagado}
                                        prefix={<DollarOutlined />}
                                        precision={0}
                                        valueStyle={{ color: '#1890ff' }}
                                    />
                                </Card>
                            </Col>
                            <Col span={6}>
                                <Card>
                                    <Statistic
                                        title="Tiempo Promedio"
                                        value={historial.tiempoPromedioMinutos}
                                        suffix="min"
                                        prefix={<ClockCircleOutlined />}
                                        valueStyle={{ color: '#722ed1' }}
                                    />
                                </Card>
                            </Col>
                            <Col span={6}>
                                <Card>
                                    <Statistic
                                        title="Estado Actual"
                                        value={historial.registros[0]?.estado === 'DENTRO' ? 'DENTRO' : 'AFUERA'}
                                        valueStyle={{
                                            color: historial.registros[0]?.estado === 'DENTRO' ? '#cf1322' : '#52c41a'
                                        }}
                                    />
                                </Card>
                            </Col>
                        </Row>

                        <Table
                            columns={columns}
                            dataSource={historial.registros}
                            rowKey="id"
                            loading={loading}
                            pagination={{ pageSize: 10 }}
                            scroll={{ y: 400 }}
                            bordered
                        />
                    </>
                )}

                {placa && historial && historial.totalVisitas === 0 && (
                    <Empty description={`No se encontraron registros para la placa ${placa}`} />
                )}
            </Card>
        </>
    )
}

export default VehicleSearch
