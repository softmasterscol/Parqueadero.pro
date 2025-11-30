/* eslint-disable prettier/prettier */
import { useState, useEffect, JSX } from 'react'
import { Layout, Menu, message, theme, Button, Tag, Typography } from 'antd'
import { ThemeProvider, useTheme } from '../contexts/ThemeContext'
import { NotificationProvider } from '../contexts/NotificationContext'
import AuditLog from './AuditLog'
import {
  CarOutlined,
  DollarOutlined,
  LineChartOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  DashboardOutlined,
  ExportOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  BulbOutlined,
  BulbFilled,
  ThunderboltOutlined,
  BellOutlined
} from '@ant-design/icons'

import Dashboard from './Dashboard'
import EntryForm from './EntryForm'
import ExitForm from './ExitForm'
import Reports from './Reports'
import Settings from './Settings'
import { UserManagement } from './UserManagement'
import { Login } from './Login'
import { CashControl } from './CashControl'
import VehicleSearch from './VehicleSearch'
import LiveClock from './LiveClock'
import AdvancedStatistics from './AdvancedStatistics'
import SystemNotifications from './SystemNotifications'

import { CobroExitoso, RegistroExitoso, ConfiguracionItem, Usuario } from '../../../shared/types'

const { Sider, Content, Header } = Layout
const { Title } = Typography

function AppContent(): JSX.Element {
  const [messageApi, contextHolder] = message.useMessage()
  const [reciboSalidaData, setReciboSalidaData] = useState<CobroExitoso | null>(null)
  const [ticketEntradaData, setTicketEntradaData] = useState<RegistroExitoso | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const { theme: currentTheme, toggleTheme } = useTheme()


  useEffect(() => {
    window.api.onImpresionFinalizada(() => {
      setReciboSalidaData(null)
      setTicketEntradaData(null)
    })
  }, [])

  useEffect(() => {
    const handlePrint = async () => {
      if (reciboSalidaData) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        await window.api.imprimirRecibo()
      }
    }
    handlePrint()
  }, [reciboSalidaData])

  useEffect(() => {
    const handlePrint = async () => {
      if (ticketEntradaData) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        await window.api.imprimirRecibo()
      }
    }
    handlePrint()
  }, [ticketEntradaData])
  const [selectedKey, setSelectedKey] = useState('1')
  const [user, setUser] = useState<Usuario | null>(null)

  // Keyboard shortcuts configuration
  // Keyboard shortcuts configuration


  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken()

  // Keyboard shortcuts removed temporarily

  // Check if user is already logged in (optional: persist session)
  // For now, we start with login screen every time

  const handleLoginSuccess = (loggedInUser: Usuario) => {
    setUser(loggedInUser)
    setSelectedKey('1') // Reset to dashboard
  }

  const handleLogout = () => {
    setUser(null)
    setSelectedKey('1')
  }

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />
  }

  const menuItems = [
    {
      key: '1',
      icon: <DashboardOutlined />,
      label: 'Dashboard'
    },
    {
      key: '2',
      icon: <CarOutlined />,
      label: 'Ingreso Vehículo'
    },
    {
      key: '3',
      icon: <ExportOutlined />,
      label: 'Salida de Vehículo'
    },
    {
      key: '6',
      icon: <FileTextOutlined />,
      label: 'Buscar Vehículo'
    },
    {
      key: '8',
      icon: <DollarOutlined />,
      label: 'Control de Caja'
    },
    {
      key: '10',
      icon: <ThunderboltOutlined />,
      label: 'Estadísticas Avanzadas'
    },
    {
      key: '11',
      icon: <BellOutlined />,
      label: 'Notificaciones'
    },
    // Only show Reports and Settings to Admin
    ...(user.role === 'ADMIN'
      ? [
        {
          key: '4',
          icon: <LineChartOutlined />,
          label: 'Reportes'
        },
        {
          key: '5',
          icon: <SettingOutlined />,
          label: 'Configuración'
        },
        {
          key: '7',
          icon: <UserOutlined />,
          label: 'Usuarios'
        },
        {
          key: '9',
          icon: <SafetyCertificateOutlined />,
          label: 'Auditoría'
        }
      ]
      : [])
  ]

  const renderContent = () => {
    switch (selectedKey) {
      case '1':
        return <Dashboard />
      case '2':
        return (
          <EntryForm
            user={user}
            onSuccess={() => {
              // Optional: refresh dashboard or show notification
            }}
            onReset={() => { }}
          />
        )
      case '3':
        return <ExitForm user={user} onSuccess={() => { }} onReset={() => { }} />
      case '4':
        return user.role === 'ADMIN' ? <Reports /> : <div>Acceso Denegado</div>
      case '5':
        return user.role === 'ADMIN' ? <Settings onConfigChange={() => { }} /> : <div>Acceso Denegado</div>
      case '6':
        return <VehicleSearch />
      case '7':
        return user.role === 'ADMIN' ? <UserManagement /> : <div>Acceso Denegado</div>
      case '8':
        return <CashControl user={user} />
      case '9':
        return user.role === 'ADMIN' ? <AuditLog /> : <div>Acceso Denegado</div>
      case '10':
        return <AdvancedStatistics />
      case '11':
        return <SystemNotifications />
      default:
        return <Dashboard />
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div
          style={{
            height: 32,
            margin: 16,
            background: 'rgba(255, 255, 255, 0.2)',
            borderRadius: 6
          }}
        />
        <Menu
          theme="dark"
          defaultSelectedKeys={['1']}
          mode="inline"
          items={menuItems}
          selectedKeys={[selectedKey]}
          onClick={(e) => setSelectedKey(e.key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: '12px 24px',
            background: colorBgContainer,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Title level={4} style={{ margin: 0 }}>
              Softmasters Parking Pro
            </Title>
            <LiveClock showSeconds={true} showDate={true} format24h={true} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>

            <Button
              type="text"
              icon={currentTheme === 'dark' ? <BulbFilled /> : <BulbOutlined />}
              onClick={toggleTheme}
              title={currentTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {currentTheme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
            </Button>
            <Tag icon={<UserOutlined />} color={user.role === 'ADMIN' ? 'gold' : 'blue'}>
              {user.nombre} ({user.role})
            </Tag>
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} danger>
              Salir
            </Button>
          </div>
        </Header>
        <Content style={{ margin: '0 16px' }}>
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
              marginTop: 16
            }}
          >
            {renderContent()}
          </div>
        </Content>
        <Layout.Footer style={{ textAlign: 'center' }}>
          Softmasters Parking Pro ©{new Date().getFullYear()} Created by Softmasters Colombia
        </Layout.Footer>
      </Layout>

    </Layout>
  )
}

function App(): JSX.Element {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </ThemeProvider>
  )
}

export default App
