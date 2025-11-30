import React, { useState, useEffect } from 'react'
import { Card, Button, Statistic, Row, Col, Modal, message, Descriptions } from 'antd'
import {
    DollarOutlined,
    UnlockOutlined,
    LockOutlined,
    PrinterOutlined
} from '@ant-design/icons'
import { Usuario, Turno } from '../../../shared/types'

interface CashControlProps {
    user: Usuario
}

export const CashControl = ({ user }: CashControlProps) => {
    const [turnoActual, setTurnoActual] = useState<Turno | null>(null)
    const [loading, setLoading] = useState(false)
    const [modalVisible, setModalVisible] = useState(false)
    const [confirmModalVisible, setConfirmModalVisible] = useState(false)
    const [resumenCierre, setResumenCierre] = useState<{
        total: number
        fechaInicio: string
        fechaFin: string
    } | null>(null)

    const fetchTurno = async () => {
        try {
            const turno = await window.api.getTurnoActual(user.id)
            setTurnoActual(turno)
        } catch (error) {
            console.error('Error al obtener turno:', error)
        }
    }

    useEffect(() => {
        fetchTurno()
    }, [user])

    const handleAbrirTurno = async () => {
        setLoading(true)
        try {
            console.log('Intentando abrir turno para usuario:', user.id)
            const result = await window.api.abrirTurno(user.id)
            if (result.success) {
                message.success('Turno abierto correctamente')
                await fetchTurno()
            } else {
                console.warn('Fallo al abrir turno:', result.message)
                message.error(result.message || 'Error al abrir turno')
            }
        } catch (error) {
            console.error('Excepción al abrir turno:', error)
            message.error('Error de conexión al abrir turno')
        } finally {
            setLoading(false)
        }
    }

    const showConfirmCierre = () => {
        if (!turnoActual) return
        setConfirmModalVisible(true)
    }

    const handleConfirmarCierre = async () => {
        if (!turnoActual) return
        setConfirmModalVisible(false)
        setLoading(true)
        try {
            console.log('Intentando cerrar turno:', turnoActual.id)
            const result = await window.api.cerrarTurno({
                usuarioId: user.id,
                turnoId: turnoActual.id
            })
            if (result.success && result.total !== undefined) {
                console.log('Turno cerrado exitosamente. Total:', result.total)
                setResumenCierre({
                    total: result.total,
                    fechaInicio: result.fechaInicio || '',
                    fechaFin: result.fechaFin || ''
                })
                setTurnoActual(null)
                setModalVisible(true)
                message.success('Turno cerrado correctamente')
                // Refresh turno status to ensure UI is in sync
                await fetchTurno()
            } else {
                console.warn('Fallo al cerrar turno:', result.message)
                message.error(result.message || 'Error al cerrar turno')
            }
        } catch (error) {
            console.error('Excepción al cerrar turno:', error)
            message.error('Error al cerrar turno. Verifique la consola.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ padding: 24 }}>
            <Card title="Control de Caja y Turnos" bordered={false}>
                <Row gutter={16} justify="center">
                    <Col span={8}>
                        <Statistic
                            title="Estado del Turno"
                            value={turnoActual ? 'ABIERTO' : 'CERRADO'}
                            valueStyle={{ color: turnoActual ? '#3f8600' : '#cf1322' }}
                            prefix={turnoActual ? <UnlockOutlined /> : <LockOutlined />}
                        />
                    </Col>
                    <Col span={8}>
                        {turnoActual && (
                            <Statistic
                                title="Hora de Apertura"
                                value={new Date(turnoActual.fecha_inicio).toLocaleString()}
                                valueStyle={{ fontSize: 16 }}
                            />
                        )}
                    </Col>
                </Row>

                <div style={{ marginTop: 30, textAlign: 'center' }}>
                    {!turnoActual ? (
                        <Button
                            type="primary"
                            size="large"
                            icon={<UnlockOutlined />}
                            onClick={handleAbrirTurno}
                            loading={loading}
                        >
                            Abrir Turno
                        </Button>
                    ) : (
                        <Button
                            type="primary"
                            danger
                            size="large"
                            icon={<LockOutlined />}
                            onClick={showConfirmCierre}
                            loading={loading}
                        >
                            Cerrar Turno
                        </Button>
                    )}
                </div>
            </Card>

            <Modal
                title="¿Cerrar Turno?"
                open={confirmModalVisible}
                onOk={handleConfirmarCierre}
                onCancel={() => setConfirmModalVisible(false)}
                okText="Cerrar Turno"
                cancelText="Cancelar"
                confirmLoading={loading}
            >
                <p>Se calculará el total recaudado desde la apertura del turno.</p>
                <p>¿Está seguro de que desea cerrar el turno actual?</p>
            </Modal>

            <Modal
                title="Resumen de Cierre de Turno"
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={[
                    <Button key="print" icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>,
                    <Button key="close" type="primary" onClick={() => setModalVisible(false)}>
                        Aceptar
                    </Button>
                ]}
            >
                {resumenCierre && (
                    <Descriptions column={1} bordered>
                        <Descriptions.Item label="Usuario">{user.nombre}</Descriptions.Item>
                        <Descriptions.Item label="Fecha Apertura">
                            {new Date(resumenCierre.fechaInicio).toLocaleString()}
                        </Descriptions.Item>
                        <Descriptions.Item label="Fecha Cierre">
                            {new Date(resumenCierre.fechaFin).toLocaleString()}
                        </Descriptions.Item>
                        <Descriptions.Item label="Total Recaudado">
                            <span style={{ fontSize: 18, fontWeight: 'bold', color: 'green' }}>
                                ${resumenCierre.total.toLocaleString()}
                            </span>
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>
        </div>
    )
}
