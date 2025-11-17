import type { IPDFBookProperties } from './IPDF.mjs';

export interface IPDFImageData {
  // data: any;
  data: string | ArrayBuffer
  width?: number;
  height?: number;
  ratio?: number;
}

export interface IPDFInvoiceImage {
  url: string;
  _data?: IPDFImageData;
}

export interface IPDFInvoiceInfoField {
  title: string;
  value: string;
}

export interface IPDFInvoiceTotals {
  totalHt: IPDFInvoiceInfoField;
  totalVat: IPDFInvoiceInfoField;
  total: IPDFInvoiceInfoField;  
}

export interface IPDFInvoiceArticle {
  name?: string;
  code?: string;
  ref?: string;
  quantity?: string;
  price?: string;
  vat?: string;
  vatAmount?: string;
  total?: string;
  comment?: string;
}

export interface IPDFTableHeaders {
  name?: string;  
  quantity?: string;
  price?: string;
  vat?: string;
  vatAmount?: string;
  total?: string;
}



export interface IPDFInvoiceDocument {
  title: string;
  from?: {
    name?: string;
    lines?: string[];

    contact?: {
      title?: string;
      lines?: string[];
      email?: string;
      tel?: string;
    }
  },
  subject?: string;
  
  number?: IPDFInvoiceInfoField;
  date?: IPDFInvoiceInfoField;
  dueDate?: IPDFInvoiceInfoField;
  siret?: IPDFInvoiceInfoField;
  taxNumber?: IPDFInvoiceInfoField;

  to?: {
    name?: string;
    lines?: string[];    
    contact?: {
      lines?: string[];
      email?: string;
      tel?: string;
    }
  },


  tableHeadings: IPDFTableHeaders;

  articles?: IPDFInvoiceArticle[];

  totals?: IPDFInvoiceTotals;
  description?: string[];

  bottom?: string[];

  payment?: string[];

  properties?: IPDFBookProperties;
}

