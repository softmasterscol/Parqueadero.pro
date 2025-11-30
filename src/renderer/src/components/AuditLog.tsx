import { useState, useEffect, useCallback } from 'react'
import { Table, Card, DatePicker, Button, Space, Tag, message, Select } from 'antd'
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { AuditoriaLog } from '../../../shared/types'

const { RangePicker } = DatePicker

const AuditLog = () => {
    const [logs, setLogs] = useState<AuditoriaLog[]>([])
    const [loading, setLoading] = useState(false)
    const [fechas, setFechas] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
        dayjs().subtract(7, 'days'),
        dayjs()
    ])
    const [users, setUsers] = useState<{ id: number; username: string }[]>([])
    const [selectedUser, setSelectedUser] = useState<number | undefined>(undefined)

    const cargarLogs = useCallback(async () => {
        setLoading(true)
        try {
            const filtros = {
                fechaInicio: fechas[0].format('YYYY-MM-DD'),
                fechaFin: fechas[1].format('YYYY-MM-DD'),
                usuarioId: selectedUser
            }
            const data = await window.api.getAuditoria(filtros)
            setLogs(data)
        } catch (error: any) {
            message.error('Error al cargar auditoría: ' + error.message)
        } finally {
            setLoading(false)
        }
    }, [fechas, selectedUser])

    useEffect(() => {
        cargarLogs()
        // Cargar usuarios para el filtro
        window.api.getUsers().then(setUsers).catch(console.error)
    }, [cargarLogs])

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 60
        },
        {
            title: 'Fecha/Hora',
            dataIndex: 'fecha',
            key: 'fecha',
            render: (text: string) => dayjs(text).format('YYYY-MM-DD HH:mm:ss'),
            width: 160
        },
        {
            title: 'Usuario',
            dataIndex: 'username',
            key: 'username',
            render: (text: string) => <Tag color="blue">{text || 'Sistema'}</Tag>,
            width: 120
        },
        {
            title: 'Acción',
            dataIndex: 'accion',
            key: 'accion',
            render: (text: string) => {
                let color = 'default'
                if (text === 'LOGIN') color = 'green'
                if (text === 'LOGIN_FAIL') color = 'red'
                if (text === 'INGRESO') color = 'cyan'
                if (text === 'SALIDA') color = 'orange'
                if (text.includes('DELETE')) color = 'volcano'
                if (text.includes('UPDATE')) color = 'blue'
                if (text.includes('CREATE')) color = 'geekblue'
                return <Tag color={color}>{text}</Tag>
            },
            width: 150
        },
        {
            title: 'Detalles',
            dataIndex: 'detalles',
            key: 'detalles',
            ellipsis: true
        }
    ]

    return (
        <Card title="Registro de Auditoría" extra={<Button icon={<ReloadOutlined />} onClick={cargarLogs} />}>
            <Space style={{ marginBottom: 16 }}>
                <RangePicker
                    value={fechas}
                    onChange={(dates) => {
                        if (dates && dates[0] && dates[1]) {
                            setFechas([dates[0], dates[1]])
                        }
                    }}
                />
                <Select
                    style={{ width: 200 }}
                    placeholder="Filtrar por usuario"
                    allowClear
                    onChange={setSelectedUser}
                    options={users.map((u) => ({ label: u.username, value: u.id }))}
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={cargarLogs}>
                    Buscar
                </Button>
            </Space>

            <Table
                columns={columns}
                dataSource={logs}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
                size="small"
            />
        </Card>
    )
}

export default AuditLog
