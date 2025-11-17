import jsPDF from 'jspdf';
import type { IPDFLineOptions } from '../interfaces/IPDF.mjs';
import { PDFLayoutElement } from './PDFLayoutElement.mjs';
import type { PDFCoordinate } from './PDFUnits.mjs';


export class PDFHorizontalLineElement extends PDFLayoutElement {

  public options: IPDFLineOptions = {};

  constructor(protected doc: jsPDF, options?: IPDFLineOptions|undefined) {
    super(doc, options);

    this.options = Object.assign({}, {      
    }, 
    options || {});
  }

  protected drawSelf(pt: PDFCoordinate): void {
    super.drawSelf(pt);
    this.doc.setDrawColor(this.options.color || '#cccccc');
    this.doc.line(pt.x, pt.y, pt.x + this.size.width, pt.y)      
  }
}