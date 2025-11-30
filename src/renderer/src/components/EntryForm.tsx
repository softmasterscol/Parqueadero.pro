import React, { useState, useEffect, useCallback } from 'react'
import { Card, Form, Input, Select, Button, message, Alert, Modal } from 'antd'
import {
  PrinterOutlined,
  CarFilled,
  TruckOutlined
} from '@ant-design/icons'
import { TipoVehiculo, RegistroExitoso, EstadoOcupacion, Usuario } from '../../../shared/types'
import QRCode from 'qrcode'
import { TicketEntradaImprimir, generateTicketHTML } from './Ticket'
import { useNotification } from '../contexts/NotificationContext'
import { useTheme } from '../contexts/ThemeContext'

const { Option } = Select

interface EntryFormProps {
  user: Usuario | null
  onSuccess: (data: RegistroExitoso) => void
  onReset: () => void
}

const EntryForm = ({ user, onSuccess, onReset }: EntryFormProps) => {
  const [form] = Form.useForm()
  const selectedTipoId = Form.useWatch('tipoId', form)
  const [tiposVehiculo, setTiposVehiculo] = useState<TipoVehiculo[]>([])
  const [estadoOcupacion, setEstadoOcupacion] = useState<EstadoOcupacion | null>(null)
  const [messageApi, contextHolder] = message.useMessage()
  const [ticketData, setTicketData] = useState<RegistroExitoso | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [config, setConfig] = useState<Record<string, string>>({})
  const { showSuccess, showError } = useNotification()
  const { theme } = useTheme()

  const cargarTipos = useCallback(() => {
    window.api
      .getTiposVehiculo()
      .then((tipos) => setTiposVehiculo(tipos))
      .catch((err) => messageApi.error(`Error al cargar tipos: ${err.message}`))
  }, [messageApi])

  const cargarEstadoOcupacion = useCallback(() => {
    window.api
      .getEstadoOcupacion()
      .then((estado) => {
        setEstadoOcupacion(estado)
        // La alerta visual ya se muestra en el formulario con los componentes Alert
        // No necesitamos mostrar notificación emergente cada vez que se carga
      })
      .catch((err) => console.error('Error al cargar estado de ocupación:', err))
  }, [])

  const cargarConfig = useCallback(() => {
    window.api
      .getConfiguracion()
      .then((items) => {
        const configObj = items.reduce((acc, item) => {
          acc[item.key] = item.value
          return acc
        }, {} as Record<string, string>)
        setConfig(configObj)
      })
      .catch((err) => console.error('Error al cargar configuración:', err))
  }, [])

  useEffect(() => {
    cargarTipos()
    cargarEstadoOcupacion()
    cargarConfig()
    // Auto-refresh occupancy every 30 seconds
    const interval = setInterval(cargarEstadoOcupacion, 30000)
    return () => clearInterval(interval)
  }, [cargarTipos, cargarEstadoOcupacion, cargarConfig])

  const handleSubmit = (values: { placa: string; tipoId: number }) => {
    const tipoNombre =
      tiposVehiculo.find((t) => t.id === Number(values.tipoId))?.nombre || 'Desconocido'

    messageApi.loading({ content: 'Registrando...', key: 'entrada' })
    window.api
      .registrarVehiculo({
        placa: values.placa,
        tipoId: Number(values.tipoId),
        tipoNombre: tipoNombre,
        usuarioId: user?.id
      })
      .then(async (res) => {
        messageApi.success({ content: res.message, key: 'entrada' })
        showSuccess({ message: 'Entrada registrada', description: `Vehículo ${values.placa} ingresado exitosamente` })
        form.resetFields()
        cargarEstadoOcupacion() // Refresh occupancy status
        setTicketData(res)
        setShowModal(true)
        onReset()
        onSuccess(res)

        // Auto-print logic
        if (config.auto_print_entry === 'true' && config.default_printer) {
          try {
            const qrData = {
              type: 'ENTRADA',
              id: res.id,
              placa: res.placa,
              tipo: res.tipo_nombre,
              entrada: res.hora_entrada
            }
            const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrData), { width: 120 })
            const htmlContent = generateTicketHTML(res, config, qrCodeDataUrl)
            await window.api.printDirect(htmlContent, config.default_printer)
            messageApi.success('Ticket enviado a la impresora')
          } catch (error) {
            console.error('Error auto-printing:', error)
            messageApi.error('Error al imprimir ticket automáticamente')
          }
        }
      })
      .catch((err) => {
        messageApi.error({ content: `Error: ${err.message}`, key: 'entrada' })
        showError({ message: 'Error al registrar', description: err.message })
      })
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <>
      {/* Print Modal */}
      <Modal
        title="Ticket de Entrada"
        open={showModal}
        onCancel={() => setShowModal(false)}
        width={400}
        footer={[
          <Button key="close" onClick={() => setShowModal(false)}>
            Cerrar
          </Button>,
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={handlePrint}>
            Imprimir
          </Button>
        ]}
      >
        <TicketEntradaImprimir data={ticketData} config={config} />
      </Modal>

      {/* Main Form */}
      <Card title="Registrar Nueva Entrada" style={{ maxWidth: 600, margin: '0 auto' }}>
        {contextHolder}
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="placa"
            label="Placa del Vehículo:"
            rules={[{ required: true, message: 'Por favor ingrese la placa' }]}
          >
            <Input
              placeholder="ABC123"
              style={{ textTransform: 'uppercase' }}
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="tipoId"
            label="Tipo de Vehículo:"
            rules={[{ required: true, message: 'Por favor seleccione un tipo' }]}
            initialValue={tiposVehiculo.length > 0 ? tiposVehiculo[0].id : ''}
          >
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {tiposVehiculo.map((tipo) => {
                const isSelected = selectedTipoId === tipo.id

                // Mapeo de iconos y colores según el nombre del tipo
                let iconContent: React.ReactNode = <CarFilled style={{ fontSize: '28px', color: '#fff' }} />
                let iconColor = '#1890ff'
                let gradientColor = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'

                const tipoLower = tipo.nombre.toLowerCase()

                if (tipoLower.includes('moto') || tipoLower.includes('motocicleta')) {
                  iconContent = <span style={{ fontSize: '32px' }}>🏍️</span>
                  iconColor = '#ff4d4f'
                  gradientColor = 'linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)'
                } else if (tipoLower.includes('bici') || tipoLower.includes('bicicleta')) {
                  iconContent = <span style={{ fontSize: '32px' }}>🚲</span>
                  iconColor = '#52c41a'
                  gradientColor = 'linear-gradient(135deg, #52c41a 0%, #237804 100%)'
                } else if (tipoLower.includes('camion') || tipoLower.includes('camioneta')) {
                  iconContent = <TruckOutlined style={{ fontSize: '28px', color: '#fff' }} />
                  iconColor = '#faad14'
                  gradientColor = 'linear-gradient(135deg, #faad14 0%, #d48806 100%)'
                } else if (tipoLower.includes('auto') || tipoLower.includes('carro')) {
                  iconContent = <CarFilled style={{ fontSize: '28px', color: '#fff' }} />
                  iconColor = '#1890ff'
                  gradientColor = 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)'
                }

                return (
                  <div
                    key={tipo.id}
                    onClick={() => form.setFieldValue('tipoId', tipo.id)}
                    style={{
                      flex: '1 1 calc(50% - 12px)',
                      minWidth: '140px',
                      padding: '20px 16px',
                      border: isSelected ? `3px solid ${iconColor}` : `2px solid ${theme === 'dark' ? '#434343' : '#d9d9d9'}`,
                      borderRadius: '12px',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      background: isSelected ? `${gradientColor}` : (theme === 'dark' ? '#1f1f1f' : '#fff'),
                      boxShadow: isSelected
                        ? `0 8px 24px rgba(24, 144, 255, 0.3)`
                        : `0 2px 8px rgba(0,0,0,${theme === 'dark' ? '0.3' : '0.08'})`,
                      transform: isSelected ? 'translateY(-4px) scale(1.02)' : 'translateY(0) scale(1)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = iconColor
                        e.currentTarget.style.transform = 'translateY(-2px) scale(1.01)'
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = theme === 'dark' ? '#434343' : '#d9d9d9'
                        e.currentTarget.style.transform = 'translateY(0) scale(1)'
                        e.currentTarget.style.boxShadow = `0 2px 8px rgba(0,0,0,${theme === 'dark' ? '0.3' : '0.08'})`
                      }
                    }}
                  >
                    <div style={{
                      width: '56px',
                      height: '56px',
                      margin: '0 auto 12px',
                      borderRadius: '50%',
                      background: isSelected ? 'rgba(255,255,255,0.3)' : `${gradientColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: isSelected ? 'inset 0 2px 8px rgba(0,0,0,0.1)' : '0 4px 12px rgba(0,0,0,0.1)'
                    }}>
                      {iconContent}
                    </div>
                    <div style={{
                      fontWeight: isSelected ? 'bold' : '600',
                      color: isSelected ? '#fff' : (theme === 'dark' ? '#ffffff' : '#262626'),
                      marginBottom: '6px',
                      fontSize: '14px'
                    }}>
                      {tipo.nombre}
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: isSelected ? 'rgba(255,255,255,0.9)' : (theme === 'dark' ? '#bfbfbf' : '#8c8c8c'),
                      fontWeight: isSelected ? '500' : 'normal'
                    }}>
                      ${tipo.tarifa_por_minuto}/min
                    </div>
                  </div>
                )
              })}
            </div>
          </Form.Item>

          {/* Capacity Status Alerts */}
          {estadoOcupacion && estadoOcupacion.estado === 'lleno' && (
            <Alert
              message="PARQUEADERO LLENO"
              description={`Capacidad máxima alcanzada (${estadoOcupacion.capacidadMaxima} vehículos).`}
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {estadoOcupacion && estadoOcupacion.estado === 'casi_lleno' && (
            <Alert
              message="PARQUEADERO CASI LLENO"
              description={`Quedan ${estadoOcupacion.espaciosDisponibles} espacios de ${estadoOcupacion.capacidadMaxima}.`}
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          {estadoOcupacion && estadoOcupacion.estado === 'disponible' && estadoOcupacion.porcentajeOcupacion > 0 && (
            <Alert
              message={`Ocupación: ${estadoOcupacion.vehiculosDentro}/${estadoOcupacion.capacidadMaxima} (${estadoOcupacion.porcentajeOcupacion}%)`}
              type="success"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              disabled={estadoOcupacion?.estado === 'lleno'}
            >
              Registrar Entrada
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </>
  )
}

export default EntryForm
