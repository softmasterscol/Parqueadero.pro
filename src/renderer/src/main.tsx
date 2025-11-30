/* eslint-disable prettier/prettier */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './components/App'
import './index.css'
import './styles/animations.css'
import 'antd/dist/reset.css'

import { ErrorBoundary } from './components/ErrorBoundary'

console.log('🚀 main.tsx cargando...')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)

console.log('✅ React renderizado')
