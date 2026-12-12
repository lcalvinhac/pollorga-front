/** Feuille de style embarquée dans le HTML de la facture (Tailwind n'y est pas disponible). */
export const INVOICE_CSS = `
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  line-height: 1.6;
  color: #333;
  background: #fff;
}

.invoice-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
  background: white;
}

.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 40px;
  border-bottom: 3px solid #667eea;
  padding-bottom: 20px;
}

.practitioner-info h1 {
  color: #667eea;
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 5px;
}

.practitioner-info p {
  color: #666;
  font-size: 14px;
}

.invoice-details {
  text-align: right;
}

.invoice-details h2 {
  color: #333;
  font-size: 24px;
  margin-bottom: 10px;
}

.invoice-details p {
  color: #666;
  font-size: 14px;
}

.patient-info {
  background: #f8f9ff;
  border: 1px solid #e3e8ff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 30px;
}

.patient-info h3 {
  color: #4c51bf;
  font-size: 18px;
  margin-bottom: 10px;
}

.patient-info p {
  color: #5a5a5a;
  font-size: 16px;
}

.new-patient-badge {
  display: inline-block;
  background: #fef3c7;
  color: #d97706;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  margin-left: 10px;
  text-transform: uppercase;
}

.seances-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 30px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  border-radius: 8px;
  overflow: hidden;
}

.seances-table th {
  background: #667eea;
  color: white;
  padding: 15px;
  text-align: left;
  font-weight: 600;
}

.seances-table td {
  padding: 15px;
  border-bottom: 1px solid #e5e7eb;
}

.seances-table tr:nth-child(even) {
  background: #f9fafb;
}

.seances-table tr:hover {
  background: #f3f4f6;
}

.total-section {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 30px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.total-row:last-child {
  margin-bottom: 0;
  padding-top: 10px;
  border-top: 2px solid #16a34a;
  font-size: 18px;
  font-weight: 600;
  color: #16a34a;
}

.payment-info {
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.payment-info h4 {
  color: #ea580c;
  font-size: 16px;
  margin-bottom: 10px;
}

.payment-info p {
  color: #5a5a5a;
  font-size: 14px;
  margin-bottom: 5px;
}

.footer {
  text-align: center;
  color: #9ca3af;
  font-size: 12px;
  border-top: 1px solid #e5e7eb;
  padding-top: 20px;
}

@media print {
  body { background: white; }
  .invoice-container { padding: 20px; }
}
`;
