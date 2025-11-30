import React, { useState, useEffect, useCallback } from 'react'
import {
  Row,
  Col,
  Card,
  Form,
  Input,
  Button,
  Table,
  Space,
  Popconfirm,
  Modal,
  InputNumber,
  message,
  Tabs,
  Radio,
  Select,
  Switch,
  Tag,
  Upload,
  Image
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SettingOutlined,
  DollarOutlined,
  SaveOutlined,
  PercentageOutlined,
  UploadOutlined,
  PrinterOutlined
} from '@ant-design/icons'
import { TipoVehiculo, ConfiguracionItem, TarifaEspecial } from '../../../shared/types'
import BackupManager from './BackupManager'

interface SettingsProps {
  onConfigChange: (config: Record<string, string>) => void
}

const Settings = ({ onConfigChange }: SettingsProps) => {
  const [formGeneral] = Form.useForm()
  const [formTarifa] = Form.useForm()
  const [formTarifaEspecial] = Form.useForm()
  const [tiposVehiculo, setTiposVehiculo] = useState<TipoVehiculo[]>([])
  const [tarifasEspeciales, setTarifasEspeciales] = useState<TarifaEspecial[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isModalTarifaEspecialOpen, setIsModalTarifaEspecialOpen] = useState(false)
  const [editingTipo, setEditingTipo] = useState<TipoVehiculo | null>(null)
  const [editingTarifaEspecial, setEditingTarifaEspecial] = useState<TarifaEspecial | null>(null)
  const [fraccionMinutos, setFraccionMinutos] = useState(0)
  const [printers, setPrinters] = useState<Array<{ name: string; displayName: string; isDefault: boolean }>>([])
  const [logoPath, setLogoPath] = useState<string>('')
  const [messageApi, contextHolder] = message.useMessage()

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true)
      const [config, tipos, tarifasEsp, printersList] = await Promise.all([
        window.api.getConfiguracion(),
        window.api.getTiposVehiculo(),
        window.api.getTarifasEspeciales(),
        window.api.getPrinters()
      ])

      const configObj = config.reduce((acc: Record<string, any>, item: ConfiguracionItem) => {
        acc[item.key] = item.value
        return acc
      }, {})

      // Convert boolean strings for switches
      configObj.auto_print_entry = configObj.auto_print_entry === 'true'
      configObj.auto_print_exit = configObj.auto_print_exit === 'true'

      setTiposVehiculo(tipos)
      setTarifasEspeciales(tarifasEsp)
      setPrinters(printersList)
      setFraccionMinutos(parseInt(configObj.fraccion_minutos || '0'))
      setLogoPath(configObj.logo_path || '')
      formGeneral.setFieldsValue(configObj)
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error al cargar datos: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }, [formGeneral, messageApi])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const handleSaveGeneral = async (values: Record<string, string>) => {
    try {
      messageApi.loading({ content: 'Guardando...', key: 'config' })
      const promises = Object.entries(values).map(([key, value]) =>
        window.api.updateConfiguracion({ key, value })
      )
      await Promise.all(promises)
      messageApi.success({ content: 'Configuración guardada.', key: 'config' })
      onConfigChange(values)
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error({ content: `Error: ${error.message}`, key: 'config' })
    }
  }

  const handleOpenModal = (tipo: TipoVehiculo | null) => {
    setEditingTipo(tipo)
    formTarifa.resetFields()
    if (tipo) {
      formTarifa.setFieldsValue(tipo)
    }
    setIsModalOpen(true)
  }

  const handleSaveTarifa = async (values: { nombre: string; tarifa_por_minuto: number }) => {
    try {
      messageApi.loading({ content: 'Guardando tarifa...', key: 'tarifa' })
      const promise = editingTipo
        ? window.api.updateTipoVehiculo({ ...editingTipo, ...values })
        : window.api.createTipoVehiculo(values)

      await promise
      messageApi.success({ content: 'Tarifa guardada.', key: 'tarifa' })
      setIsModalOpen(false)
      setEditingTipo(null)
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error({ content: `Error: ${error.message}`, key: 'tarifa' })
    }
  }

  const handleDeleteTarifa = async (id: number) => {
    try {
      messageApi.loading({ content: 'Eliminando...', key: 'tarifa' })
      const res = await window.api.deleteTipoVehiculo(id)
      messageApi.success({ content: res.message, key: 'tarifa' })
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error({ content: `Error: ${error.message}`, key: 'tarifa' })
    }
  }

  const columnasTarifa = [
    { title: 'Nombre', dataIndex: 'nombre', key: 'nombre' },
    {
      title: 'Tarifa por Minuto',
      dataIndex: 'tarifa_por_minuto',
      key: 'tarifa',
      render: (val: number) => `$${val}`
    },
    {
      title: 'Acciones',
      key: 'acciones',
      render: (_, record: TipoVehiculo) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => handleOpenModal(record)}>
            Editar
          </Button>
          <Popconfirm
            title="¿Eliminar esta tarifa?"
            description="No se puede borrar si está en uso."
            onConfirm={() => handleDeleteTarifa(record.id)}
            okText="Sí, Eliminar"
            cancelText="No"
          >
            <Button icon={<DeleteOutlined />} danger>
              Eliminar
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  if (loading) {
    return <div style={{ padding: '20px' }}>Cargando configuración...</div>
  }

  const handleGuardarFraccion = async () => {
    try {
      await window.api.updateConfiguracion({ key: 'fraccion_minutos', value: fraccionMinutos.toString() })
      messageApi.success('Configuración de redondeo guardada')
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error: ${error.message}`)
    }
  }

  const handleGuardarCortesia = async (tipoId: number, minutos: number) => {
    try {
      const tipo = tiposVehiculo.find((t) => t.id === tipoId)
      if (!tipo) return

      await window.api.updateTipoVehiculo({ ...tipo, tiempo_cortesia_minutos: minutos })
      messageApi.success('Tiempo de cortesía actualizado')
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error: ${error.message}`)
    }
  }

  const handleOpenModalTarifaEspecial = (tarifa: TarifaEspecial | null) => {
    setEditingTarifaEspecial(tarifa)
    formTarifaEspecial.resetFields()
    if (tarifa) {
      formTarifaEspecial.setFieldsValue(tarifa)
    }
    setIsModalTarifaEspecialOpen(true)
  }

  const handleSaveTarifaEspecial = async (values: any) => {
    try {
      messageApi.loading({ content: 'Guardando...', key: 'tarifaEsp' })
      const promise = editingTarifaEspecial
        ? window.api.updateTarifaEspecial({ ...editingTarifaEspecial, ...values })
        : window.api.createTarifaEspecial(values)

      await promise
      messageApi.success({ content: 'Tarifa especial guardada', key: 'tarifaEsp' })
      setIsModalTarifaEspecialOpen(false)
      setEditingTarifaEspecial(null)
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error({ content: `Error: ${error.message}`, key: 'tarifaEsp' })
    }
  }

  const handleDeleteTarifaEspecial = async (id: number) => {
    try {
      await window.api.deleteTarifaEspecial(id)
      messageApi.success('Tarifa especial eliminada')
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error: ${error.message}`)
    }
  }

  const handleToggleTarifaEspecial = async (id: number, activo: boolean) => {
    try {
      await window.api.toggleTarifaEspecial(id, activo)
      messageApi.success('Estado actualizado')
      cargarDatos()
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error(`Error: ${error.message}`)
    }
  }

  const handleUploadLogo = async (file: File) => {
    try {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = async () => {
        const base64 = reader.result as string
        messageApi.loading({ content: 'Subiendo logo...', key: 'logo' })
        const res = await window.api.uploadLogo(base64, file.name)
        if (res.success && res.path) {
          await window.api.updateConfiguracion({ key: 'logo_path', value: res.path })
          setLogoPath(res.path)
          messageApi.success({ content: 'Logo actualizado', key: 'logo' })
        } else {
          messageApi.error({ content: 'Error al subir logo: ' + res.error, key: 'logo' })
        }
      }
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error('Error: ' + error.message)
    }
    return false // Prevent default upload behavior
  }

  const handleDeleteLogo = async () => {
    try {
      if (logoPath) {
        await window.api.deleteLogo(logoPath)
        await window.api.updateConfiguracion({ key: 'logo_path', value: '' })
        setLogoPath('')
        messageApi.success('Logo eliminado')
      }
    } catch (err: unknown) {
      const error = err as Error
      messageApi.error('Error: ' + error.message)
    }
  }

  return (
    <>
      {contextHolder}
      <Tabs
        defaultActiveKey="1"
        type="card"
        size="large"
        items={[
          {
            key: '1',
            label: (
              <span>
                <SettingOutlined />
                General
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24}>
                  <Card title="Configuración General">
                    <Form form={formGeneral} layout="vertical" onFinish={handleSaveGeneral}>
                      <Form.Item
                        name="nombre_parqueadero"
                        label="Nombre del Parqueadero"
                        rules={[{ required: true }]}
                      >
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="nit_rut" label="NIT o RUT" rules={[{ required: true }]}>
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="telefono" label="Teléfono" rules={[{ required: true }]}>
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="direccion" label="Dirección" rules={[{ required: true }]}>
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item
                        name="capacidad_maxima"
                        label="Capacidad Máxima del Parqueadero"
                        tooltip="Número máximo de vehículos permitidos simultáneamente"
                        rules={[{ required: true }]}
                      >
                        <InputNumber
                          size="large"
                          min={1}
                          max={1000}
                          addonAfter="vehículos"
                          style={{ width: '100%' }}
                        />
                      </Form.Item>

                      <Card type="inner" title="Personalización de Impresión" style={{ marginBottom: 24 }}>
                        <Form.Item
                          name="default_printer"
                          label="Impresora Predeterminada"
                          tooltip="Seleccione la impresora para tickets y recibos"
                        >
                          <Select allowClear placeholder="Seleccionar impresora" size="large">
                            {printers.map((p) => (
                              <Select.Option key={p.name} value={p.name}>
                                {p.displayName} {p.isDefault ? '(Predeterminada del Sistema)' : ''}
                              </Select.Option>
                            ))}
                          </Select>
                        </Form.Item>

                        <Row gutter={16}>
                          <Col span={12}>
                            <Form.Item
                              name="auto_print_entry"
                              valuePropName="checked"
                              label="Auto-imprimir Ticket Entrada"
                              tooltip="Imprimir automáticamente al registrar ingreso"
                            >
                              <Switch checkedChildren="Sí" unCheckedChildren="No" />
                            </Form.Item>
                          </Col>
                          <Col span={12}>
                            <Form.Item
                              name="auto_print_exit"
                              valuePropName="checked"
                              label="Auto-imprimir Recibo Salida"
                              tooltip="Imprimir automáticamente al registrar salida"
                            >
                              <Switch checkedChildren="Sí" unCheckedChildren="No" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item label="Logo del Parqueadero">
                          <Space direction="vertical" style={{ width: '100%' }}>
                            {logoPath && (
                              <div style={{ marginBottom: 10, border: '1px dashed #d9d9d9', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                                <Image
                                  src={`file://${logoPath.replace(/\\/g, '/')}`}
                                  height={100}
                                  style={{ objectFit: 'contain' }}
                                />
                              </div>
                            )}
                            <Space>
                              <Upload
                                beforeUpload={handleUploadLogo}
                                showUploadList={false}
                                accept="image/*"
                              >
                                <Button icon={<UploadOutlined />}>Subir Logo</Button>
                              </Upload>
                              {logoPath && (
                                <Button
                                  danger
                                  icon={<DeleteOutlined />}
                                  onClick={handleDeleteLogo}
                                >
                                  Eliminar Logo
                                </Button>
                              )}
                            </Space>
                          </Space>
                        </Form.Item>
                      </Card>
                      <Form.Item>
                        <Button type="primary" htmlType="submit" size="large" block>
                          Guardar Configuración
                        </Button>
                      </Form.Item>
                    </Form>
                  </Card>
                </Col>
              </Row>
            )
          },
          {
            key: '2',
            label: (
              <span>
                <DollarOutlined />
                Tarifas
              </span>
            ),
            children: (
              <Card
                title="Gestión de Tarifas"
                extra={
                  <Button icon={<PlusOutlined />} type="primary" onClick={() => handleOpenModal(null)}>
                    Crear Tarifa
                  </Button>
                }
              >
                <Table
                  columns={columnasTarifa}
                  dataSource={tiposVehiculo}
                  rowKey="id"
                  pagination={false}
                  loading={loading}
                />
              </Card>
            )
          },
          {
            key: '3',
            label: (
              <span>
                <SaveOutlined />
                Backups
              </span>
            ),
            children: <BackupManager />
          },
          {
            key: '4',
            label: (
              <span>
                <PercentageOutlined />
                Tarifas Especiales
              </span>
            ),
            children: (
              <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <Card title="Redondeo por Fracciones">
                  <Row gutter={16} align="middle">
                    <Col span={16}>
                      <Radio.Group
                        value={fraccionMinutos}
                        onChange={(e) => setFraccionMinutos(e.target.value)}
                      >
                        <Radio value={0}>Sin redondeo</Radio>
                        <Radio value={15}>Cada 15 minutos</Radio>
                        <Radio value={30}>Cada 30 minutos</Radio>
                        <Radio value={60}>Cada hora</Radio>
                      </Radio.Group>
                    </Col>
                    <Col span={8}>
                      <Button type="primary" onClick={handleGuardarFraccion}>
                        Guardar
                      </Button>
                    </Col>
                  </Row>
                </Card>

                <Card title="Tiempo de Cortesía por Tipo de Vehículo">
                  <Space direction="vertical" style={{ width: '100%' }}>
                    {tiposVehiculo.map((tipo) => (
                      <Row key={tipo.id} gutter={16} align="middle">
                        <Col span={8}>
                          <strong>{tipo.nombre}:</strong>
                        </Col>
                        <Col span={10}>
                          <InputNumber
                            min={0}
                            max={120}
                            value={tipo.tiempo_cortesia_minutos || 0}
                            onChange={(value) => handleGuardarCortesia(tipo.id, value || 0)}
                            addonAfter="min"
                            style={{ width: '100%' }}
                          />
                        </Col>
                        <Col span={6}>
                          <span style={{ fontSize: '0.85em', color: '#666' }}>
                            (Primeros {tipo.tiempo_cortesia_minutos || 0} min gratis)
                          </span>
                        </Col>
                      </Row>
                    ))}
                  </Space>
                </Card>

                <Card
                  title="Tarifas Diferenciadas"
                  extra={
                    <Button
                      icon={<PlusOutlined />}
                      type="primary"
                      onClick={() => handleOpenModalTarifaEspecial(null)}
                    >
                      Crear Tarifa
                    </Button>
                  }
                >
                  <Table
                    columns={[
                      { title: 'Nombre', dataIndex: 'nombre', key: 'nombre' },
                      {
                        title: 'Tipo Vehículo',
                        dataIndex: 'tipo_vehiculo_id',
                        key: 'tipo',
                        render: (id: number) => tiposVehiculo.find((t) => t.id === id)?.nombre || 'N/A'
                      },
                      {
                        title: 'Día',
                        dataIndex: 'dia_semana',
                        key: 'dia',
                        render: (dia: number | null) => {
                          if (dia === null) return 'Todos'
                          const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
                          return dias[dia]
                        }
                      },
                      {
                        title: 'Horario',
                        key: 'horario',
                        render: (_: any, record: TarifaEspecial) => {
                          if (!record.hora_inicio && !record.hora_fin) return 'Todo el día'
                          return `${record.hora_inicio || '00:00'} - ${record.hora_fin || '23:59'}`
                        }
                      },
                      {
                        title: 'Ajuste',
                        dataIndex: 'multiplicador',
                        key: 'mult',
                        render: (mult: number) => {
                          const porcentaje = ((mult - 1) * 100).toFixed(0)
                          const color = mult > 1 ? 'red' : 'green'
                          return (
                            <Tag color={color}>{porcentaje > 0 ? `+${porcentaje}%` : `${porcentaje}%`}</Tag>
                          )
                        }
                      },
                      {
                        title: 'Estado',
                        dataIndex: 'activo',
                        key: 'activo',
                        render: (activo: boolean, record: TarifaEspecial) => (
                          <Switch
                            checked={activo}
                            onChange={(checked) => handleToggleTarifaEspecial(record.id!, checked)}
                          />
                        )
                      },
                      {
                        title: 'Acciones',
                        key: 'acciones',
                        render: (_: any, record: TarifaEspecial) => (
                          <Space>
                            <Button
                              icon={<EditOutlined />}
                              size="small"
                              onClick={() => handleOpenModalTarifaEspecial(record)}
                            >
                              Editar
                            </Button>
                            <Popconfirm
                              title="¿Eliminar esta tarifa?"
                              onConfirm={() => handleDeleteTarifaEspecial(record.id!)}
                              okText="Sí"
                              cancelText="No"
                            >
                              <Button icon={<DeleteOutlined />} size="small" danger>
                                Eliminar
                              </Button>
                            </Popconfirm>
                          </Space>
                        )
                      }
                    ]}
                    dataSource={tarifasEspeciales}
                    rowKey="id"
                    pagination={false}
                  />
                </Card>
              </Space>
            )
          }
        ]}
      />

      <Modal
        title={editingTipo ? 'Editar Tarifa' : 'Crear Nueva Tarifa'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form
          form={formTarifa}
          layout="vertical"
          onFinish={handleSaveTarifa}
          style={{ marginTop: 24 }}
        >
          <Form.Item name="nombre" label="Nombre del Tipo" rules={[{ required: true }]}>
            <Input size="large" placeholder="Ej: Camioneta" />
          </Form.Item>
          <Form.Item
            name="tarifa_por_minuto"
            label="Tarifa por Minuto"
            rules={[{ required: true }]}
          >
            <InputNumber size="large" min={0} prefix="$" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" size="large" block>
              Guardar Tarifa
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingTarifaEspecial ? 'Editar Tarifa Especial' : 'Crear Tarifa Especial'}
        open={isModalTarifaEspecialOpen}
        onCancel={() => setIsModalTarifaEspecialOpen(false)}
        footer={null}
        width={600}
      >
        <Form form={formTarifaEspecial} layout="vertical" onFinish={handleSaveTarifaEspecial}>
          <Form.Item name="nombre" label="Nombre" rules={[{ required: true }]}>
            <Input placeholder="Ej: Nocturna, Fin de Semana" />
          </Form.Item>

          <Form.Item name="tipo_vehiculo_id" label="Tipo de Vehículo" rules={[{ required: true }]}>
            <Select>
              {tiposVehiculo.map((t) => (
                <Select.Option key={t.id} value={t.id}>
                  {t.nombre}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="dia_semana" label="Día de la Semana">
            <Select allowClear placeholder="Todos los días">
              <Select.Option value={null}>Todos</Select.Option>
              <Select.Option value={0}>Domingo</Select.Option>
              <Select.Option value={1}>Lunes</Select.Option>
              <Select.Option value={2}>Martes</Select.Option>
              <Select.Option value={3}>Miércoles</Select.Option>
              <Select.Option value={4}>Jueves</Select.Option>
              <Select.Option value={5}>Viernes</Select.Option>
              <Select.Option value={6}>Sábado</Select.Option>
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="hora_inicio" label="Hora Inicio">
                <Input placeholder="HH:MM (ej: 22:00)" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="hora_fin" label="Hora Fin">
                <Input placeholder="HH:MM (ej: 06:00)" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="multiplicador"
            label="Multiplicador de Tarifa"
            rules={[{ required: true }]}
            initialValue={1}
          >
            <InputNumber
              min={0.1}
              max={5}
              step={0.1}
              style={{ width: '100%' }}
              formatter={(value) => `${value} (${((Number(value) - 1) * 100).toFixed(0)}%)`}
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Guardar
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default Settings
