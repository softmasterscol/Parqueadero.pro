// @ts-nocheck
import { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Select, message, Popconfirm } from 'antd'
import type { TableProps } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { Usuario } from '../../../shared/types'

export const UserManagement = () => {
    const [users, setUsers] = useState<Usuario[]>([])
    const [loading, setLoading] = useState(false)
    const [isModalVisible, setIsModalVisible] = useState(false)
    const [editingUser, setEditingUser] = useState<Usuario | null>(null)
    const [form] = Form.useForm()
    const [messageApi, contextHolder] = message.useMessage()

    const loadUsers = async () => {
        setLoading(true)
        try {
            const result = await window.api.getUsers()
            setUsers(result)
        } catch (error) {
            console.error(error)
            messageApi.error('Error al cargar usuarios')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const handleAdd = () => {
        setEditingUser(null)
        form.resetFields()
        setIsModalVisible(true)
    }

    const handleEdit = (user: Usuario) => {
        setEditingUser(user)
        form.setFieldsValue(user)
        setIsModalVisible(true)
    }

    const handleDelete = async (id: number) => {
        try {
            await window.api.deleteUser(id)
            messageApi.success('Usuario eliminado')
            loadUsers()
        } catch (error) {
            messageApi.error('Error al eliminar usuario')
        }
    }

    const handleOk = async () => {
        try {
            const values = await form.validateFields()
            if (editingUser) {
                await window.api.updateUser({ ...editingUser, ...values })
                messageApi.success('Usuario actualizado')
            } else {
                await window.api.createUser(values)
                messageApi.success('Usuario creado')
            }
            setIsModalVisible(false)
            loadUsers()
        } catch (error) {
            console.error(error)
            messageApi.error('Error al guardar usuario')
        }
    }

    const columns: any = [
        {
            title: 'Nombre',
            dataIndex: 'nombre',
            key: 'nombre'
        },
        {
            title: 'Usuario',
            dataIndex: 'username',
            key: 'username'
        },
        {
            title: 'Rol',
            dataIndex: 'role',
            key: 'role'
        },
        {
            title: 'Acciones',
            key: 'actions',
            // @ts-ignore
            render: (_: any, record: any) => (
                <>
                    <Button
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                        style={{ marginRight: 8 }}
                    />
                    <Popconfirm
                        title="¿Estás seguro de eliminar este usuario?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Sí"
                        cancelText="No"
                    >
                        <Button icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </>
            )
        }
    ]

    return (
        <div>
            {contextHolder}
            <div
                style={{
                    marginBottom: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}
            >
                <h2>Gestión de Usuarios</h2>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    Nuevo Usuario
                </Button>
            </div>

            <Table columns={columns} dataSource={users} rowKey="id" loading={loading} />

            <Modal
                title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
                open={isModalVisible}
                onOk={handleOk}
                onCancel={() => setIsModalVisible(false)}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="nombre"
                        label="Nombre Completo"
                        rules={[{ required: true, message: 'Por favor ingresa el nombre' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="username"
                        label="Usuario"
                        rules={[{ required: true, message: 'Por favor ingresa el usuario' }]}
                    >
                        <Input disabled={!!editingUser} />
                    </Form.Item>
                    <Form.Item
                        name="password"
                        label="Contraseña"
                        rules={[{ required: !editingUser, message: 'Por favor ingresa la contraseña' }]}
                    >
                        <Input.Password placeholder={editingUser ? 'Dejar en blanco para no cambiar' : ''} />
                    </Form.Item>
                    <Form.Item
                        name="role"
                        label="Rol"
                        rules={[{ required: true, message: 'Por favor selecciona un rol' }]}
                    >
                        <Select>
                            <Select.Option value="ADMIN">Administrador</Select.Option>
                            <Select.Option value="OPERATOR">Operario</Select.Option>
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    )
}
