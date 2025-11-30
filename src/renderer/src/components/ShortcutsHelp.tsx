import { Modal, Table, Typography, Tag, Divider } from 'antd'
import { KeyboardOutlined } from '@ant-design/icons'
import { KeyboardShortcut, getShortcutDisplay } from '../hooks/useKeyboardShortcuts'

const { Title, Text } = Typography

interface ShortcutsHelpProps {
    visible: boolean
    onClose: () => void
    shortcuts: KeyboardShortcut[]
}

const ShortcutsHelp = ({ visible, onClose, shortcuts }: ShortcutsHelpProps) => {
    // Agrupar atajos por categoría
    const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
        const category = shortcut.category || 'General'
        if (!acc[category]) {
            acc[category] = []
        }
        acc[category].push(shortcut)
        return acc
    }, {} as Record<string, KeyboardShortcut[]>)

    const columns = [
        {
            title: 'Atajo',
            dataIndex: 'shortcut',
            key: 'shortcut',
            width: 150,
            render: (text: string) => (
                <Tag color="blue" style={{ fontSize: '13px', padding: '4px 12px' }}>
                    {text}
                </Tag>
            )
        },
        {
            title: 'Descripción',
            dataIndex: 'description',
            key: 'description'
        }
    ]

    return (
        <Modal
            title={
                <span>
                    <KeyboardOutlined style={{ marginRight: 8 }} />
                    Atajos de Teclado
                </span>
            }
            open={visible}
            onCancel={onClose}
            footer={null}
            width={700}
        >
            <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                {Object.entries(groupedShortcuts).map(([category, categoryShortcuts]) => (
                    <div key={category} style={{ marginBottom: 24 }}>
                        <Title level={5} style={{ marginBottom: 12 }}>
                            {category}
                        </Title>
                        <Table
                            columns={columns}
                            dataSource={categoryShortcuts.map((s, idx) => ({
                                key: idx,
                                shortcut: getShortcutDisplay(s),
                                description: s.description
                            }))}
                            pagination={false}
                            size="small"
                            showHeader={false}
                        />
                        <Divider />
                    </div>
                ))}

                <Text type="secondary" style={{ fontSize: '12px' }}>
                    💡 Tip: Presiona <Tag>F12</Tag> o <Tag>?</Tag> en cualquier momento para ver esta ayuda
                </Text>
            </div>
        </Modal>
    )
}

export default ShortcutsHelp
