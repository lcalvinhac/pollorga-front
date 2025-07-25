import * as React from 'react';

interface EmailTemplateProps {
  date: string;
  message?: string;
  pdfUrl: string;
}

export default function EmailTemplate({ date, message, pdfUrl }: EmailTemplateProps) {
  return (
    <div>
      <h1>Votre facture pour {date}</h1>
      {message && <p>{message}</p>}
      <p>Vous pouvez télécharger votre facture en cliquant sur le lien suivant :</p>
      <p><a href={pdfUrl}>Télécharger la facture</a></p>
    </div>
  );
}
