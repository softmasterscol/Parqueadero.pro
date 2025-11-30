import React, { useState } from 'react'
import { Card, Form, Input, Button, Typography, message } from 'antd'
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons'
import { Usuario } from '../../../shared/types'

const { Title, Text } = Typography

interface LoginProps {
  onLoginSuccess: (user: Usuario) => void
}

export const Login = ({ onLoginSuccess }: LoginProps) => {
  const [loading, setLoading] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      const result = await window.api.login(values)
      if (result.success && result.user) {
        messageApi.success('Bienvenido al sistema')
        onLoginSuccess(result.user)
      } else {
        messageApi.error(result.message || 'Credenciales incorrectas')
      }
    } catch (error) {
      messageApi.error('Error al intentar iniciar sesión')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #1890ff 0%, #001529 100%)'
      }}
    >
      {contextHolder}
      <Card
        style={{
          width: 400,
          boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
          borderRadius: '10px'
        }}
        bordered={false}
      >
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <div
            style={{
              background: '#e6f7ff',
              width: 80,
              height: 80,
              borderRadius: '50%',
              margin: '0 auto 15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <LoginOutlined style={{ fontSize: 40, color: '#1890ff' }} />
          </div>
          <Title level={3} style={{ margin: 0 }}>
            Softmasters Parking
          </Title>
          <Text type="secondary">Inicia sesión para continuar</Text>
        </div>

        <Form
          name="login"
          initialValues={{ remember: true }}
          onFinish={onFinish}
          layout="vertical"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: 'Por favor ingresa tu usuario' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Usuario" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Por favor ingresa tu contraseña' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Contraseña" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Ingresar
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            © {new Date().getFullYear()} Softmasters Colombia
          </Text>
        </div>
      </Card>
    </div>
  )
}
