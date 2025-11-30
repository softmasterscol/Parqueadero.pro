import { useState, useEffect } from 'react'
import {
    Card,
    Button,
    Switch,
    Select,
    Table,
    message,
    Modal,
    Tag,
    Row,
    Col,
    Statistic,
    Space,
    Alert,
    Tooltip
} from 'antd'
import {
    SaveOutlined,
    DeleteOutlined,
    ExportOutlined,
    ReloadOutlined,
    WarningOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined
} from '@ant-design/icons'
import { BackupInfo, BackupConfig } from '../../../shared/types'

const BackupManager = () => {
    const [backups, setBackups] = useState<BackupInfo[]>([])
    const [config, setConfig] = useState<BackupConfig>({
        enabled: false,
        frequency: 'daily',
        lastBackup: null,
        maxBackups: 30
    })
    const [loading, setLoading] = useState(false)
    const [messageApi, contextHolder] = message.useMessage()

    const cargarBackups = async () => {
        try {
            const lista = await window.api.listarBackups()
            setBackups(lista)
        } catch (error: any) {
            messageApi.error(`Error al cargar backups: ${error.message}`)
        }
    }

    const cargarConfiguracion = async () => {
        try {
            const conf = await window.api.getConfigBackup()
            setConfig(conf)
        } catch (error: any) {
            messageApi.error(`Error al cargar configuración: ${error.message}`)
        }
    }

    useEffect(() => {
        cargarBackups()
        cargarConfiguracion()
    }, [])

    const handleCrearBackup = async () => {
        setLoading(true)
        try {
            const result = await window.api.crearBackup()
            if (result.success) {
                messageApi.success('Backup creado exitosamente')
                await cargarBackups()
                await cargarConfiguracion()
            } else {
                messageApi.error(result.message || 'Error al crear backup')
            }
        } catch (error: any) {
            messageApi.error(`Error: ${error.message}`)
        } finally {
            setLoading(false)
        }
    }

    const handleRestaurar = (filepath: string, filename: string) => {
        Modal.confirm({
            title: 'Con\ufb01rmar restauración',
            content: (
                <div>
                    <p>
                        <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
                        ¿Está seguro que desea restaurar el backup <strong>{filename}</strong>?
                    </p>
                    <Alert
                        message="Advertencia"
                        description="Esta acción reemplazará completamente la base de datos actual. Se creará un backup de seguridad antes de restaurar."
                        type="warning"
                        showIcon
                        style={{ marginTop: 16 }}
                    />
                </div>
            ),
            okText: 'Sí, restaurar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: async () => {
                setLoading(true)
                try {
                    const result = await window.api.restaurarBackup(filepath)
                    if (result.success) {
                        messageApi.success('Backup restaurado exitosamente. Reinicie la aplicación.')
                    } else {
                        messageApi.error(result.message || 'Error al restaurar backup')
                    }
                } catch (error: any) {
                    messageApi.error(`Error: ${error.message}`)
                } finally {
                    setLoading(false)
                }
            }
        })
    }

    const handleEliminar = (filepath: string, filename: string) => {
        Modal.confirm({
            title: 'Confirmar eliminación',
            content: `¿Está seguro de eliminar el backup "${filename}"?`,
            okText: 'Sí, eliminar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: async () => {
                try {
                    const result = await window.api.eliminarBackup(filepath)
                    if (result.success) {
                        messageApi.success('Backup eliminado')
                        await cargarBackups()
                    } else {
                        messageApi.error(result.message || 'Error al eliminar backup')
                    }
                } catch (error: any) {
                    messageApi.error(`Error: ${error.message}`)
                }
            }
        })
    }

    const handleExportar = async (filepath: string) => {
        try {
            const result = await window.api.exportarBackup(filepath)
            if (result.success) {
                messageApi.success(`Backup exportado a: ${result.newPath}`)
            } else {
                messageApi.error(result.message || 'Error al exportar backup')
            }
        } catch (error: any) {
            messageApi.error(`Error: ${error.message}`)
        }
    }

    const handleGuardarConfiguracion = async () => {
        try {
            const result = await window.api.setConfigBackup(config)
            if (result.success) {
                messageApi.success('Configuración guardada')
            } else {
                messageApi.error(result.message || 'Error al guardar configuración')
            }
        } catch (error: any) {
            messageApi.error(`Error: ${error.message}`)
        }
    }

    const columns = [
        {
            title: 'Archivo',
            dataIndex: 'filename',
            key: 'filename',
            render: (filename: string) => <code style={{ fontSize: '0.9em' }}>{filename}</code>
        },
        {
            title: 'Fecha y Hora',
            dataIndex: 'fecha',
            key: 'fecha',
            render: (fecha: string) => new Date(fecha).toLocaleString(),
            sorter: (a: BackupInfo, b: BackupInfo) =>
                new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        },
        {
            title: 'Tamaño',
            dataIndex: 'tamano',
            key: 'tamano',
            render: (tamano: number) => `${(tamano / 1024 / 1024).toFixed(2)} MB`
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: BackupInfo) => (
                <Space size="small">
                    <Tooltip title="Restaurar">
                        <Button
                            type="primary"
                            icon={<ReloadOutlined />}
                            size="small"
                            onClick={() => handleRestaurar(record.filepath, record.filename)}
                        >
                            Restaurar
                        </Button>
                    </Tooltip>
                    <Tooltip title="Exportar a otra ubicación">
                        <Button
                            icon={<ExportOutlined />}
                            size="small"
                            onClick={() => handleExportar(record.filepath)}
                        >
                            Exportar
                        </Button>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                        <Button
                            danger
                            icon={<DeleteOutlined />}
                            size="small"
                            onClick={() => handleEliminar(record.filepath, record.filename)}
                        />
                    </Tooltip>
                </Space>
            )
        }
    ]

    const diasDesdeUltimoBackup = config.lastBackup
        ? Math.floor(
            (Date.now() - new Date(config.lastBackup).getTime()) / (1000 * 60 * 60 * 24)
        )
        : null

    return (
        <>
            {contextHolder}
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                {/* Alerta si no hay backups recientes */}
                {diasDesdeUltimoBackup && diasDesdeUltimoBackup > 7 && (
                    <Alert
                        message="Advertencia: Sin backups recientes"
                        description={`Hace ${diasDesdeUltimoBackup} días que no se crea un backup. Se recomienda crear uno ahora.`}
                        type="warning"
                        showIcon
                        icon={<WarningOutlined />}
                    />
                )}

                {/* Configuración de Backup Automático */}
                <Card title="Configuración de Backup Automático" extra={<CheckCircleOutlined style={{ color: config.enabled ? '#52c41a' : '#d9d9d9' }} />}>
                    <Row gutter={16} align="middle">
                        <Col span={8}>
                            <Space>
                                <span>Backup Automático:</span>
                                <Switch
                                    checked={config.enabled}
                                    onChange={(checked) => setConfig({ ...config, enabled: checked })}
                                />
                                <Tag color={config.enabled ? 'green' : 'red'}>
                                    {config.enabled ? 'Activo' : 'Inactivo'}
                                </Tag>
                            </Space>
                        </Col>
                        <Col span={8}>
                            <Space>
                                <span>Frecuencia:</span>
                                <Select
                                    value={config.frequency}
                                    onChange={(value) => setConfig({ ...config, frequency: value })}
                                    style={{ width: 120 }}
                                    disabled={!config.enabled}
                                >
                                    <Select.Option value="daily">Diario (2 AM)</Select.Option>
                                    <Select.Option value="weekly">Semanal (Dom 2 AM)</Select.Option>
                                </Select>
                            </Space>
                        </Col>
                        <Col span={8}>
                            <Button
                                type="primary"
                                icon={<SaveOutlined />}
                                onClick={handleGuardarConfiguracion}
                            >
                                Guardar Configuración
                            </Button>
                        </Col>
                    </Row>

                    <Row gutter={16} style={{ marginTop: 16 }}>
                        <Col span={12}>
                            <Statistic
                                title="Último Backup"
                                value={config.lastBackup ? new Date(config.lastBackup).toLocaleString() : 'Nunca'}
                                prefix={<ClockCircleOutlined />}
                                valueStyle={{ fontSize: 16 }}
                            />
                        </Col>
                        <Col span={12}>
                            <Statistic
                                title="Backups Almacenados"
                                value={backups.length}
                                suffix={`/ ${config.maxBackups}`}
                                valueStyle={{ fontSize: 16 }}
                            />
                        </Col>
                    </Row>
                </Card>

                {/* Crear Backup Manual */}
                <Card title="Backup Manual">
                    <Button
                        type="primary"
                        size="large"
                        icon={<SaveOutlined />}
                        onClick={handleCrearBackup}
                        loading={loading}
                        block
                        style={{ background: '#52c41a', borderColor: '#52c41a' }}
                    >
                        Crear Backup Ahora
                    </Button>
                </Card>

                {/* Lista de Backups */}
                <Card title={`Backups Disponibles (${backups.length})`}>
                    <Table
                        columns={columns}
                        dataSource={backups}
                        rowKey="filepath"
                        pagination={{ pageSize: 10 }}
                        locale={{ emptyText: 'No hay backups disponibles' }}
                        size="middle"
                    />
                </Card>
            </Space>
        </>
    )
}

export default BackupManager
