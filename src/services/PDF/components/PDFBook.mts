import { jsPDF } from 'jspdf';
import { PDFFontEmbed } from '../fonts/PDFFontEmbed.mjs';
import type { IPDFBookOptions } from '../interfaces/IPDF.mjs';
import { PDFPage } from './PDFPage.mjs';


export class PDFBook {

  private _pages: PDFPage[] = []
  private _doc: jsPDF;

  constructor(private options: IPDFBookOptions) {
    this._doc = new jsPDF({
      unit: 'mm',
      format: 'a4',
      putOnlyUsedFonts: true,
      floatPrecision: 16, // or "smart", default is 16
    });

    const properties = this.options?.properties;
    if (properties) {
      this._doc.setProperties({
        title: properties.title || '',
        subject: properties.subject || '',
        author: properties.author || '',
        keywords: properties.keywords || '',
        creator: properties.creator || '',
      });
      if (properties.creationDate) {
        this._doc.setCreationDate(properties.creationDate);
      }
      if (properties.fileId) {
        this._doc.setFileId(properties.fileId)
      }
    }

    // Set document global font
    PDFFontEmbed.embed(this._doc, 'helvetica');
    this._doc.setFont('helvetica');
  }

  get pdfDoc() {
    return this._doc;
  }

  addPage() {
    const page = new PDFPage(this._doc, {});
    this._pages.push(page);
    return page;
  }

  async render() {
    for (let i = 0; i < this._pages.length; ++i) {
      if (i > 0) {
        this._doc.addPage();
      }

      await this._pages[i]!.render({
        options: this.options,
      });
    }
  }


}
