import type { CSSProperties } from 'react';

interface EmailTemplateProps {
  date: string;
  message?: string;
  /** Nom du praticien connecté (profil), pour la signature. */
  practitionerName: string;
}

// Les clients mail ignorent les feuilles de style : tout le style est en ligne.
// Les blocs répétés partagent ces styles au lieu de les recopier.
const TEXT_COLOR = '#5a5a5a';
const MUTED_COLOR = '#6b7280';
const BORDER_COLOR = '#e5e7eb';
const ACCENT_COLOR = '#667eea';

/** Encadré coloré (salutation, message personnel, informations). */
function card(backgroundColor: string, borderColor: string): CSSProperties {
  return {
    backgroundColor,
    border: `1px solid ${borderColor}`,
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '24px',
  };
}

/** Titre d'un encadré, avec une icône à gauche. */
function cardTitle(color: string, fontSize: string, marginBottom: string): CSSProperties {
  return {
    color,
    fontSize,
    fontWeight: '600',
    margin: `0 0 ${marginBottom} 0`,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  };
}

function cardText(fontSize: string): CSSProperties {
  return { color: TEXT_COLOR, fontSize, margin: '0', lineHeight: '1.6' };
}

export function EmailTemplate({ date, message, practitionerName }: EmailTemplateProps) {
  return (
    <html>
      {/* Email HTML rendered by @react-email/render, not a Next.js page: a plain <head>, not next/head. */}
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
            background: `linear-gradient(135deg, ${ACCENT_COLOR} 0%, #764ba2 100%)`,
            padding: '32px 24px',
            textAlign: 'center'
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
            <div style={card('#f8f9ff', '#e3e8ff')}>
              <h2 style={cardTitle('#4c51bf', '20px', '12px')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>👋</span>
                  <span>Bonjour !</span>
                </div>
              </h2>
              <p style={cardText('16px')}>
                Veuillez trouver ci-joint votre facture pour les séances du mois de <strong>{date.toLowerCase()}</strong>.
              </p>
            </div>

            {/* Custom message if provided */}
            {message && message.trim() && (
              <div style={card('#fff7ed', '#fed7aa')}>
                <h3 style={cardTitle('#ea580c', '16px', '8px')}>
                  <span>💬</span> Message personnel
                </h3>
                <p style={{ ...cardText('15px'), whiteSpace: 'pre-line' }}>
                  {message}
                </p>
              </div>
            )}

            {/* Instructions */}
            <div style={card('#f0fdf4', '#bbf7d0')}>
              <h3 style={cardTitle('#16a34a', '16px', '12px')}>
                <span>📋</span> Informations importantes
              </h3>
              <ul style={{ ...cardText('14px'), paddingLeft: '20px' }}>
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
              textAlign: 'center',
              padding: '24px 0 0 0',
              borderTop: `1px solid ${BORDER_COLOR}`
            }}>
              <p style={{
                color: MUTED_COLOR,
                fontSize: '14px',
                margin: '0 0 8px 0'
              }}>
                Une question ? Je suis là pour vous aider
              </p>
              <div style={{
                display: 'inline-block',
                backgroundColor: ACCENT_COLOR,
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
            borderTop: `1px solid ${BORDER_COLOR}`,
            textAlign: 'center'
          }}>
            <p style={{
              color: MUTED_COLOR,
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
              {practitionerName}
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
