import React from 'react';

interface EmailTemplateProps {
  date: string;
  message?: string;
}

export function EmailTemplate({ date, message }: EmailTemplateProps) {
  return (
    <html>
      {/* Email HTML rendered by @react-email/render, not a Next.js page, so next/head does not apply. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        lineHeight: '1.6',
        color: '#333333',
        margin: '0',
        padding: '0',
        backgroundColor: '#f8f9fa'
      }}>
        {/* Main container */}
        <div style={{
          maxWidth: '600px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
        }}>

          {/* Header with gradient */}
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '32px 24px',
            textAlign: 'center' as const
          }}>
            <h1 style={{
              color: '#ffffff',
              fontSize: '28px',
              fontWeight: '600',
              margin: '0 0 8px 0',
              textShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
              Votre Facture
            </h1>
            <p style={{
              color: '#e8eaff',
              fontSize: '16px',
              margin: '0',
              opacity: '0.9'
            }}>
              {date}
            </p>
          </div>

          {/* Main content */}
          <div style={{ padding: '32px 24px' }}>

            {/* Greeting */}
            <div style={{
              backgroundColor: '#f8f9ff',
              border: '1px solid #e3e8ff',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '24px'
            }}>
              <h2 style={{
                color: '#4c51bf',
                fontSize: '20px',
                fontWeight: '600',
                margin: '0 0 12px 0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <span>
                    👋
                  </span>
                  <span>
                    Bonjour !
                  </span>
                </div>
              </h2>
              <p style={{
                color: '#5a5a5a',
                fontSize: '16px',
                margin: '0',
                lineHeight: '1.6'
              }}>
                Veuillez trouver ci-joint votre facture pour les séances du mois de <strong>{date.toLowerCase()}</strong>.
              </p>
            </div>

            {/* Custom message if provided */}
            {message && message.trim() && (
              <div style={{
                backgroundColor: '#fff7ed',
                border: '1px solid #fed7aa',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '24px'
              }}>
                <h3 style={{
                  color: '#ea580c',
                  fontSize: '16px',
                  fontWeight: '600',
                  margin: '0 0 8px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span>💬</span> Message personnel
                </h3>
                <p style={{
                  color: '#5a5a5a',
                  fontSize: '15px',
                  margin: '0',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-line' as const
                }}>
                  {message}
                </p>
              </div>
            )}

            {/* Instructions */}
            <div style={{
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '24px'
            }}>
              <h3 style={{
                color: '#16a34a',
                fontSize: '16px',
                fontWeight: '600',
                margin: '0 0 12px 0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span>📋</span> Informations importantes
              </h3>
              <ul style={{
                color: '#5a5a5a',
                fontSize: '14px',
                margin: '0',
                paddingLeft: '20px',
                lineHeight: '1.6'
              }}>
                <li style={{ marginBottom: '6px' }}>
                  La facture est jointe à cet email au format PDF
                </li>
                <li style={{ marginBottom: '6px' }}>
                  Conservez ce document pour vos remboursements
                </li>
                <li>
                  N&apos;hésitez pas à me contacter pour toute question
                </li>
              </ul>
            </div>

            {/* Contact section */}
            <div style={{
              textAlign: 'center' as const,
              padding: '24px 0 0 0',
              borderTop: '1px solid #e5e7eb'
            }}>
              <p style={{
                color: '#6b7280',
                fontSize: '14px',
                margin: '0 0 8px 0'
              }}>
                Une question ? Je suis là pour vous aider
              </p>
              <div style={{
                display: 'inline-block',
                backgroundColor: '#667eea',
                color: '#ffffff',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '500',
                textDecoration: 'none'
              }}>
                📧 Répondre à cet email
              </div>
            </div>

          </div>

          {/* Footer */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '20px 24px',
            borderTop: '1px solid #e5e7eb',
            textAlign: 'center' as const
          }}>
            <p style={{
              color: '#6b7280',
              fontSize: '14px',
              margin: '0 0 4px 0'
            }}>
              Cordialement,
            </p>
            <p style={{
              color: '#374151',
              fontSize: '16px',
              fontWeight: '600',
              margin: '0'
            }}>
              Louis Pollart
            </p>
            <p style={{
              color: '#9ca3af',
              fontSize: '13px',
              margin: '8px 0 0 0'
            }}>
              Votre praticien
            </p>
          </div>

        </div>

        {/* Spacer for email clients */}
        <div style={{ height: '32px' }}></div>

      </body>
    </html>
  )
}
