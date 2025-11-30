import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { CobroExitoso, RegistroExitoso } from '../../../shared/types'

export const ReciboSalidaImprimir = ({
  data,
  config
}: {
  data: CobroExitoso | null
  config: Record<string, string>
}) => {
  const [qrCode, setQrCode] = useState<string>('')

  useEffect(() => {
    if (data) {
      const qrData = {
        type: 'SALIDA',
        placa: data.placa,
        entrada: data.hora_entrada,
        salida: data.hora_salida,
        total: data.total
      }
      QRCode.toDataURL(JSON.stringify(qrData), { width: 120 }).then(setQrCode)
    }
  }, [data])

  if (!data) return null

  return (
    <div className="ticket-impresion" style={ticketStyles.container}>
      {/* Header with Logo */}
      <div style={ticketStyles.header}>
        {config.logo_path && (
          <img
            src={`file://${config.logo_path}`}
            alt="Logo"
            style={ticketStyles.logo}
          />
        )}
        <h2 style={ticketStyles.title}>{config.nombre_parqueadero || 'Parking System'}</h2>
        <p style={ticketStyles.subtitle}>NIT: {config.nit_rut || 'N/A'}</p>
        <p style={ticketStyles.subtitle}>Tel: {config.telefono || 'N/A'}</p>
        <p style={ticketStyles.subtitle}>{config.direccion || ''}</p>
      </div>

      <div style={ticketStyles.divider}></div>

      {/* Receipt Type */}
      <h3 style={ticketStyles.receiptType}>RECIBO DE SALIDA</h3>

      <div style={ticketStyles.divider}></div>

      {/* Vehicle Info */}
      <div style={ticketStyles.infoSection}>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Placa:</span>
          <span style={ticketStyles.value}>{data.placa}</span>
        </div>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Entrada:</span>
          <span style={ticketStyles.value}>{new Date(data.hora_entrada).toLocaleString('es-CO')}</span>
        </div>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Salida:</span>
          <span style={ticketStyles.value}>{new Date(data.hora_salida).toLocaleString('es-CO')}</span>
        </div>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Tiempo:</span>
          <span style={ticketStyles.value}>{data.minutos} min</span>
        </div>
      </div>

      <div style={ticketStyles.divider}></div>

      {/* Total */}
      <div style={ticketStyles.totalSection}>
        <span style={ticketStyles.totalLabel}>TOTAL A PAGAR:</span>
        <span style={ticketStyles.totalValue}>${data.total?.toLocaleString('es-CO') || '0'}</span>
      </div>

      <div style={ticketStyles.divider}></div>

      {/* QR Code */}
      {qrCode && (
        <div style={ticketStyles.qrSection}>
          <img src={qrCode} alt="QR Code" style={ticketStyles.qr} />
          <p style={ticketStyles.qrText}>Escanea para verificar</p>
        </div>
      )}

      {/* Footer */}
      <p style={ticketStyles.footer}>¡Gracias por su visita!</p>
      <p style={ticketStyles.footerSmall}>Conserve este recibo</p>
    </div>
  )
}

export const TicketEntradaImprimir = ({
  data,
  config
}: {
  data: RegistroExitoso | null
  config: Record<string, string>
}) => {
  const [qrCode, setQrCode] = useState<string>('')

  useEffect(() => {
    if (data) {
      const qrData = {
        type: 'ENTRADA',
        id: data.id,
        placa: data.placa,
        tipo: data.tipo_nombre,
        entrada: data.hora_entrada
      }
      QRCode.toDataURL(JSON.stringify(qrData), { width: 120 }).then(setQrCode)
    }
  }, [data])

  if (!data) return null

  return (
    <div className="ticket-impresion" style={ticketStyles.container}>
      {/* Header with Logo */}
      <div style={ticketStyles.header}>
        {config.logo_path && (
          <img
            src={`file://${config.logo_path}`}
            alt="Logo"
            style={ticketStyles.logo}
          />
        )}
        <h2 style={ticketStyles.title}>{config.nombre_parqueadero || 'Parking System'}</h2>
        <p style={ticketStyles.subtitle}>NIT: {config.nit_rut || 'N/A'}</p>
        <p style={ticketStyles.subtitle}>Tel: {config.telefono || 'N/A'}</p>
        <p style={ticketStyles.subtitle}>{config.direccion || ''}</p>
      </div>

      <div style={ticketStyles.divider}></div>

      {/* Ticket Type */}
      <h3 style={ticketStyles.receiptType}>TICKET DE ENTRADA</h3>
      <p style={ticketStyles.ticketId}>ID: {data.id}</p>

      <div style={ticketStyles.divider}></div>

      {/* Vehicle Info */}
      <div style={ticketStyles.infoSection}>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Placa:</span>
          <span style={ticketStyles.value}>{data.placa}</span>
        </div>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Tipo:</span>
          <span style={ticketStyles.value}>{data.tipo_nombre}</span>
        </div>
        <div style={ticketStyles.row}>
          <span style={ticketStyles.label}>Entrada:</span>
          <span style={ticketStyles.value}>{new Date(data.hora_entrada).toLocaleString('es-CO')}</span>
        </div>
      </div>

      <div style={ticketStyles.divider}></div>

      {/* QR Code */}
      {qrCode && (
        <div style={ticketStyles.qrSection}>
          <img src={qrCode} alt="QR Code" style={ticketStyles.qr} />
          <p style={ticketStyles.qrText}>Escanea para salida rápida</p>
        </div>
      )}

      {/* Footer */}
      <p style={ticketStyles.footer}>¡Bienvenido!</p>
      <p style={ticketStyles.footerSmall}>CONSERVE ESTE TICKET</p>
      <p style={ticketStyles.footerSmall}>Se requiere para la salida</p>
    </div>
  )
}

// Estilos inline para asegurar portabilidad en impresión
const ticketStyles = {
  container: {
    width: '80mm',
    padding: '10mm',
    fontFamily: 'Arial, sans-serif',
    fontSize: '12px',
    color: '#000',
    backgroundColor: '#fff'
  } as React.CSSProperties,
  header: {
    textAlign: 'center' as const,
    marginBottom: '8px'
  } as React.CSSProperties,
  logo: {
    maxWidth: '150px',
    maxHeight: '60px',
    marginBottom: '8px',
    objectFit: 'contain' as const
  } as React.CSSProperties,
  title: {
    margin: '4px 0',
    fontSize: '16px',
    fontWeight: 'bold' as const,
    textTransform: 'uppercase' as const
  } as React.CSSProperties,
  subtitle: {
    margin: '2px 0',
    fontSize: '10px',
    color: '#666'
  } as React.CSSProperties,
  divider: {
    borderTop: '1px dashed #000',
    margin: '8px 0'
  } as React.CSSProperties,
  receiptType: {
    textAlign: 'center' as const,
    fontSize: '14px',
    fontWeight: 'bold' as const,
    margin: '8px 0'
  } as React.CSSProperties,
  ticketId: {
    textAlign: 'center' as const,
    fontSize: '10px',
    color: '#666',
    margin: '4px 0'
  } as React.CSSProperties,
  infoSection: {
    margin: '8px 0'
  } as React.CSSProperties,
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '3px 0',
    borderBottom: '1px dotted #ddd'
  } as React.CSSProperties,
  label: {
    fontWeight: 'bold' as const,
    fontSize: '11px'
  } as React.CSSProperties,
  value: {
    fontSize: '11px'
  } as React.CSSProperties,
  totalSection: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px 0',
    backgroundColor: '#f0f0f0',
    marginBottom: '8px'
  } as React.CSSProperties,
  totalLabel: {
    fontSize: '13px',
    fontWeight: 'bold' as const
  } as React.CSSProperties,
  totalValue: {
    fontSize: '16px',
    fontWeight: 'bold' as const
  } as React.CSSProperties,
  qrSection: {
    textAlign: 'center' as const,
    margin: '12px 0'
  } as React.CSSProperties,
  qr: {
    width: '120px',
    height: '120px'
  } as React.CSSProperties,
  qrText: {
    fontSize: '9px',
    color: '#666',
    margin: '4px 0'
  } as React.CSSProperties,
  footer: {
    textAlign: 'center' as const,
    fontSize: '12px',
    fontWeight: 'bold' as const,
    margin: '8px 0'
  } as React.CSSProperties,
  footerSmall: {
    textAlign: 'center' as const,
    fontSize: '9px',
    color: '#666',
    margin: '2px 0'
  } as React.CSSProperties
}

export const generateTicketHTML = (data: RegistroExitoso, config: Record<string, string>, qrCodeDataUrl: string) => {
  return `
    <html>
      <head>
        <style>
          body { font-family: 'Courier New', monospace; font-size: 12px; width: 80mm; margin: 0; padding: 5mm; }
          .header { text-align: center; margin-bottom: 8px; }
          .logo { max-width: 150px; max-height: 60px; object-fit: contain; margin-bottom: 8px; }
          .title { font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 4px 0; }
          .subtitle { font-size: 10px; color: #000; margin: 2px 0; }
          .divider { border-top: 1px dashed #000; margin: 8px 0; }
          .receipt-type { text-align: center; font-size: 14px; font-weight: bold; margin: 8px 0; }
          .row { display: flex; justify-content: space-between; padding: 2px 0; }
          .label { font-weight: bold; font-size: 11px; }
          .value { font-size: 11px; text-align: right; }
          .qr-section { text-align: center; margin: 12px 0; }
          .footer { text-align: center; font-size: 12px; font-weight: bold; margin: 8px 0; }
          .footer-small { text-align: center; font-size: 10px; color: #000; margin: 2px 0; }
          .total-section { background-color: #eee; padding: 5px; font-weight: bold; display: flex; justify-content: space-between; margin: 5px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          ${config.logo_path ? `<img src="file://${config.logo_path.replace(/\\/g, '/')}" class="logo" />` : ''}
          <div class="title">${config.nombre_parqueadero || 'Parking System'}</div>
          <div class="subtitle">NIT: ${config.nit_rut || 'N/A'}</div>
          <div class="subtitle">Tel: ${config.telefono || 'N/A'}</div>
          <div class="subtitle">${config.direccion || ''}</div>
        </div>
        
        <div class="divider"></div>
        
        <div class="receipt-type">TICKET DE ENTRADA</div>
        <div class="subtitle" style="text-align: center">ID: ${data.id}</div>
        
        <div class="divider"></div>
        
        <div class="row">
          <span class="label">Placa:</span>
          <span class="value" style="font-size: 14px; font-weight: bold;">${data.placa}</span>
        </div>
        <div class="row">
          <span class="label">Tipo:</span>
          <span class="value">${data.tipo_nombre}</span>
        </div>
        <div class="row">
          <span class="label">Entrada:</span>
          <span class="value">${new Date(data.hora_entrada).toLocaleString('es-CO')}</span>
        </div>
        
        <div class="divider"></div>
        
        ${qrCodeDataUrl ? `
        <div class="qr-section">
          <img src="${qrCodeDataUrl}" width="120" height="120" />
          <div class="footer-small">Escanea para salida rápida</div>
        </div>
        ` : ''}
        
        <div class="footer">¡Bienvenido!</div>
        <div class="footer-small">CONSERVE ESTE TICKET</div>
        <div class="footer-small">Se requiere para la salida</div>
      </body>
    </html>
  `
}

export const generateReceiptHTML = (data: CobroExitoso, config: Record<string, string>, qrCodeDataUrl: string) => {
  return `
    <html>
      <head>
        <style>
          body { font-family: 'Courier New', monospace; font-size: 12px; width: 80mm; margin: 0; padding: 5mm; }
          .header { text-align: center; margin-bottom: 8px; }
          .logo { max-width: 150px; max-height: 60px; object-fit: contain; margin-bottom: 8px; }
          .title { font-size: 16px; font-weight: bold; text-transform: uppercase; margin: 4px 0; }
          .subtitle { font-size: 10px; color: #000; margin: 2px 0; }
          .divider { border-top: 1px dashed #000; margin: 8px 0; }
          .receipt-type { text-align: center; font-size: 14px; font-weight: bold; margin: 8px 0; }
          .row { display: flex; justify-content: space-between; padding: 2px 0; }
          .label { font-weight: bold; font-size: 11px; }
          .value { font-size: 11px; text-align: right; }
          .qr-section { text-align: center; margin: 12px 0; }
          .footer { text-align: center; font-size: 12px; font-weight: bold; margin: 8px 0; }
          .footer-small { text-align: center; font-size: 10px; color: #000; margin: 2px 0; }
          .total-section { background-color: #eee; padding: 5px; font-weight: bold; display: flex; justify-content: space-between; margin: 5px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          ${config.logo_path ? `<img src="file://${config.logo_path.replace(/\\/g, '/')}" class="logo" />` : ''}
          <div class="title">${config.nombre_parqueadero || 'Parking System'}</div>
          <div class="subtitle">NIT: ${config.nit_rut || 'N/A'}</div>
          <div class="subtitle">Tel: ${config.telefono || 'N/A'}</div>
          <div class="subtitle">${config.direccion || ''}</div>
        </div>
        
        <div class="divider"></div>
        
        <div class="receipt-type">RECIBO DE SALIDA</div>
        
        <div class="divider"></div>
        
        <div class="row">
          <span class="label">Placa:</span>
          <span class="value" style="font-size: 14px; font-weight: bold;">${data.placa}</span>
        </div>
        <div class="row">
          <span class="label">Entrada:</span>
          <span class="value">${new Date(data.hora_entrada).toLocaleString('es-CO')}</span>
        </div>
        <div class="row">
          <span class="label">Salida:</span>
          <span class="value">${new Date(data.hora_salida).toLocaleString('es-CO')}</span>
        </div>
        <div class="row">
          <span class="label">Tiempo:</span>
          <span class="value">${data.minutos} min</span>
        </div>
        
        <div class="divider"></div>
        
        <div class="total-section">
          <span>TOTAL:</span>
          <span style="font-size: 16px;">$${data.total?.toLocaleString('es-CO') || '0'}</span>
        </div>
        
        <div class="divider"></div>
        
        ${qrCodeDataUrl ? `
        <div class="qr-section">
          <img src="${qrCodeDataUrl}" width="120" height="120" />
          <div class="footer-small">Escanea para verificar</div>
        </div>
        ` : ''}
        
        <div class="footer">¡Gracias por su visita!</div>
        <div class="footer-small">Conserve este recibo</div>
      </body>
    </html>
  `
}
