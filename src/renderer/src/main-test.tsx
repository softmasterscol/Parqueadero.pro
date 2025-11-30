import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import 'antd/dist/reset.css'

// Componente de prueba simple
function TestApp() {
    return (
        <div style={{ padding: '20px', fontSize: '24px' }}>
            <h1>🚀 Test - La aplicación está funcionando</h1>
            <p>Si ves esto, React está cargando correctamente.</p>
            <p>Hora: {new Date().toLocaleTimeString()}</p>
        </div>
    )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <TestApp />
    </React.StrictMode>
)
