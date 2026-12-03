import { downloadFile } from './client';

/** Backend-generated PDF documents for download. */
export const documentsApi = {
  salesInvoicePdf: (id: string, number: string) =>
    downloadFile(`/documents/sales-invoices/${id}/pdf`, `invoice-${number}.pdf`),

  purchaseOrderPdf: (id: string, number: string) =>
    downloadFile(`/documents/purchase-orders/${id}/pdf`, `purchase-order-${number}.pdf`),
};
