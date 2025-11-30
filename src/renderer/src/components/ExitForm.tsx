import React, { useState, useCallback, useEffect } from 'react'
import {
  Card,
  Form,
  AutoComplete,
  Button,
  Statistic,
  message,
  Collapse,
  InputNumber,
  Select,
  Alert,
  Modal,
  Row,
  Col,
  Spin
} from 'antd'
import { CobroExitoso, PlacaActiva, CostoActualResponse, Usuario } from '../../../shared/types'
import QRCode from 'qrcode'
import { ReciboSalidaImprimir, generateReceiptHTML } from './Ticket'
import { SearchOutlined, DollarOutlined, ClockCircleOutlined, CarOutlined, PercentageOutlined, PrinterOutlined } from '@ant-design/icons'

const { Panel } = Collapse

interface ExitFormProps {
  user: Usuario | null
  onSuccess: (data: CobroExitoso) => void
  onReset: () => void
}

const ExitForm = ({ user, onSuccess, onReset }: ExitFormProps) => {
  const [form] = Form.useForm()
  const [messageApi, contextHolder] = message.useMessage()
  const [placasActivas, setPlacasActivas] = useState<PlacaActiva[]>([])
  const [costoPreview, setCostoPreview] = useState<CostoActualResponse | null>(null)
  const [loadingCosto, setLoadingCosto] = useState(false)
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState<number>(0)
  const [motivoDescuento, setMotivoDescuento] = useState<string | null>(null)
  const [reciboData, setReciboData] = useState<CobroExitoso | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [config, setConfig] = useState<Record<string, string>>({})

  const cargarPlacasActivas = useCallback(() => {
    window.api
      .getPlacasActivas()
      .then((placas) => setPlacasActivas(placas))
      .catch((err) => console.error('Error al cargar placas activas:', err))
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
    cargarPlacasActivas()
    cargarConfig()
    // Actualizar cada 30 segundos
    const interval = setInterval(cargarPlacasActivas, 30000)
    return () => clearInterval(interval)
  }, [cargarPlacasActivas, cargarConfig])

  const calcularCosto = async (placa: string) => {
    if (!placa || placa.trim() === '') {
      setCostoPreview(null)
      return
    }

    setLoadingCosto(true)
    try {
      const costo = await window.api.calcularCostoActual(placa)
      setCostoPreview(costo)
    } catch (error) {
      setCostoPreview(null)
    } finally {
      setLoadingCosto(false)
    }
  }

  const handlePlacaChange = (value: string) => {
    form.setFieldValue('placa', value.toUpperCase())
    if (value.length >= 3) {
      calcularCosto(value)
    } else {
      setCostoPreview(null)
    }
  }

  const handleSubmit = (values: { placa: string }) => {
    messageApi.loading({ content: 'Calculando...', key: 'salida' })
    if (!values.placa) {
      messageApi.error({ content: 'La placa es obligatoria.', key: 'salida' })
      return
    }
    window.api
      .registrarSalida({
        placa: values.placa,
        descuentoPorcentaje,
        motivoDescuento: descuentoPorcentaje > 0 ? motivoDescuento : null,
        usuarioId: user?.id
      })
      .then(async (res) => {
        messageApi.success({ content: res.message, key: 'salida', duration: 5 })
        form.resetFields()
        setCostoPreview(null)
        setDescuentoPorcentaje(0)
        setMotivoDescuento('')
        setReciboData(res)
        setShowModal(true)
        cargarPlacasActivas()
        onReset()
        onSuccess(res)

        // Auto-print logic
        if (config.auto_print_exit === 'true' && config.default_printer) {
          try {
            const qrData = {
              type: 'SALIDA',
              placa: res.placa,
              entrada: res.hora_entrada,
              salida: res.hora_salida,
              total: res.total
            }
            const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrData), { width: 120 })
            const htmlContent = generateReceiptHTML(res, config, qrCodeDataUrl)
            await window.api.printDirect(htmlContent, config.default_printer)
            messageApi.success('Recibo enviado a la impresora')
          } catch (error) {
            console.error('Error auto-printing:', error)
            messageApi.error('Error al imprimir recibo automáticamente')
          }
        }
      })
      .catch((err) => messageApi.error({ content: `Error: ${err.message} `, key: 'salida' }))
  }

  const handlePrint = () => {
    window.print()
  }

  const opciones = placasActivas.map((p) => ({
    value: p.placa,
    label: (
      <div>
        <strong>{p.placa}</strong> - {p.tipo_nombre}
        <span style={{ float: 'right', fontSize: '0.85em', color: '#888' }}>
          {new Date(p.hora_entrada).toLocaleTimeString()}
        </span>
      </div>
    )
  }))

  return (
    <>
      {/* Receipt Preview Modal */}
      <Modal
        title="Recibo de Salida"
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
        <ReciboSalidaImprimir data={reciboData} config={config} />
      </Modal>

      {/* Main Form */}
      <Card title="Registrar Salida y Cobrar" style={{ maxWidth: 900, margin: '0 auto' }}>
        {contextHolder}
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="placa"
            label="Placa:"
            rules={[{ required: true, message: 'Por favor ingrese o seleccione la placa' }]}
          >
            <AutoComplete
              options={opciones}
              placeholder="Escriba o seleccione una placa (ej: ABC123)"
              onChange={handlePlacaChange}
              filterOption={(inputValue, option) =>
                option?.value.toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
              }
              style={{ textTransform: 'uppercase' }}
              allowClear
            />
          </Form.Item>

          {loadingCosto && (
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <Spin tip="Calculando costo..." />
            </div>
          )}

          {costoPreview && !loadingCosto && (
            <Card
              style={{ marginBottom: 16, background: '#f0f2f5' }}
              size="small"
              title="Preview del Cobro"
            >
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic
                    title="Tipo Vehículo"
                    value={costoPreview.tipoNombre}
                    prefix={<CarOutlined />}
                    valueStyle={{ fontSize: 16 }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="Tiempo Transcurrido"
                    value={costoPreview.minutosTranscurridos}
                    suffix="min"
                    prefix={<ClockCircleOutlined />}
                    valueStyle={{ fontSize: 18, color: '#722ed1' }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="Total a Cobrar"
                    value={costoPreview.costoActual}
                    precision={0}
                    valueStyle={{ fontSize: 20, color: '#cf1322', fontWeight: 'bold' }}
                    prefix={<DollarOutlined />}
                  />
                </Col>
              </Row>
              <div style={{ marginTop: 8, fontSize: '0.9em', color: '#666' }}>
                Entrada: {new Date(costoPreview.horaEntrada).toLocaleString()} | Tarifa: $
                {costoPreview.tarifaPorMinuto}/min
              </div>
            </Card>
          )}

          {/* Discount Section */}
          <Collapse style={{ marginBottom: 16 }} ghost>
            <Panel header="Aplicar Descuento (Opcional)" key="1">
              <Row gutter={16}>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}>
                    <label>Descuento (%):</label>
                    <InputNumber
                      min={0}
                      max={100}
                      value={descuentoPorcentaje}
                      onChange={(value) => setDescuentoPorcentaje(value || 0)}
                      style={{ width: '100%' }}
                      prefix={<PercentageOutlined />}
                    />
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}>
                    <label>Motivo:</label>
                    <Select
                      value={motivoDescuento}
                      onChange={setMotivoDescuento}
                      style={{ width: '100%' }}
                      disabled={descuentoPorcentaje === 0}
                    >
                      <Select.Option value="cliente_frecuente">Cliente frecuente</Select.Option>
                      <Select.Option value="promocion">Promoción</Select.Option>
                      <Select.Option value="cortesia">Cortesía</Select.Option>
                      <Select.Option value="otro">Otro</Select.Option>
                    </Select>
                  </div>
                </Col>
              </Row>

              {descuentoPorcentaje > 0 && costoPreview && (
                <Alert
                  message={`Descuento: -$${((costoPreview.costoActual * descuentoPorcentaje) / 100).toFixed(0)} → Total final: $${(costoPreview.costoActual * (1 - descuentoPorcentaje / 100)).toFixed(0)} `}
                  type="success"
                  showIcon
                  style={{ marginTop: 8 }}
                />
              )}
            </Panel>
          </Collapse>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              style={{ background: '#28a745' }}
            >
              Registrar Salida y Cobrar
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </>
  )
}

export default ExitForm
