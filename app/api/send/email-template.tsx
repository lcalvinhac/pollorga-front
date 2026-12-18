import type { CSSProperties } from 'react';

interface EmailTemplateProps {
  /** Mois facturé, en minuscules (ex. "décembre"). */
  date: string;
  message?: string;
  /** Nom du praticien connecté (profil), pour la signature. */
  practitionerName: string;
  /** Profession du praticien connecté (profil), sous son nom dans la signature. */
  profession: string;
}

// Les clients mail ignorent les feuilles de style, souvent flex et parfois max-width : tout le style
// est en ligne et la mise en page repose sur des tableaux de présentation imbriqués (carte de 600 px
// au plus, centrée, pleine largeur sur mobile).
// Palette Pollorga (docs/design-system.md, T16).
const TEXT_COLOR = '#1D2734';
const MUTED_COLOR = '#676D74';
const BORDER_COLOR = '#E0DDD2';
const PAGE_BACKGROUND = '#F6F5EE';
const CARD_BACKGROUND = '#FFFFFF';
const FONT_STACK = '"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';

const paragraph: CSSProperties = {
  color: TEXT_COLOR,
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '0 0 16px 0',
};

export function EmailTemplate({ date, message, practitionerName, profession }: EmailTemplateProps) {
  const customMessage = message?.trim();

  return (
    <html lang="fr">
      {/* Email HTML rendered by @react-email/render, not a Next.js page: a plain <head>, not next/head. */}
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{
        fontFamily: FONT_STACK,
        color: TEXT_COLOR,
        margin: '0',
        padding: '0',
        backgroundColor: PAGE_BACKGROUND,
      }}>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ backgroundColor: PAGE_BACKGROUND, borderCollapse: 'collapse' }}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: '24px 12px' }}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{
                    maxWidth: '600px',
                    backgroundColor: CARD_BACKGROUND,
                    border: `1px solid ${BORDER_COLOR}`,
                    borderCollapse: 'collapse',
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{
                        padding: '28px 24px 20px 24px',
                        borderBottom: `1px solid ${BORDER_COLOR}`,
                      }}>
                        <h1 style={{
                          color: TEXT_COLOR,
                          fontFamily: FONT_STACK,
                          fontSize: '22px',
                          fontWeight: '600',
                          lineHeight: '1.3',
                          margin: '0',
                        }}>
                          Votre facture de {date}
                        </h1>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '24px' }}>
                        <p style={paragraph}>Bonjour,</p>
                        <p style={paragraph}>
                          Vous trouverez ci-joint votre facture pour les séances de {date}, au format PDF.
                          Je vous invite à la conserver pour vos remboursements.
                        </p>

                        {customMessage && (
                          <blockquote style={{
                            ...paragraph,
                            margin: '0 0 16px 0',
                            padding: '4px 0 4px 16px',
                            borderLeft: `3px solid ${BORDER_COLOR}`,
                            whiteSpace: 'pre-line',
                          }}>
                            {customMessage}
                          </blockquote>
                        )}

                        <p style={paragraph}>
                          Pour toute question, répondez simplement à cet e-mail.
                        </p>

                        <p style={{ ...paragraph, margin: '24px 0 0 0' }}>
                          Cordialement,
                          <br />
                          <span style={{ fontWeight: '600' }}>{practitionerName}</span>
                          <br />
                          <span style={{ color: MUTED_COLOR, fontSize: '14px' }}>{profession}</span>
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  )
}
