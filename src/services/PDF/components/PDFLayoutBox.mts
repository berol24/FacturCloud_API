import jsPDF from 'jspdf';
import type { IPDFBoxOptions } from '../interfaces/IPDF.mjs';
import { PDFLayoutElement } from './PDFLayoutElement.mjs';
import { PDFCoordinate } from './PDFUnits.mjs';



export class PDFBoxElement extends PDFLayoutElement {

  public options: IPDFBoxOptions = {};

  constructor(protected doc: jsPDF, options?: IPDFBoxOptions) {
    super(doc, options);

    this.options = Object.assign({}, {      
    }, 
    options || {});
  }

  protected drawSelf(pt: PDFCoordinate): void {
    super.drawSelf(pt);
    if (this.options.background || this.options.strokeColor) {      
      if (this.options.background) {
        this.doc.setFillColor(this.options.background);    
      }
      if (this.options.strokeColor) {
        this.doc.setDrawColor(this.options.strokeColor);
      }
      this.doc.rect(
        pt.x, 
        pt.y, 
        this.size.width, 
        this.size.height, 
        this.options.style || 'F'
      );
    }
    
    if (this.options?.border?.left) {
      this.doc.setDrawColor(this.options?.border?.left.strokeColor || "#000000");
      this.doc.line(pt.x, pt.y, pt.x, pt.y + this.size.height);
    }
    if (this.options?.border?.right) {
      this.doc.setDrawColor(this.options?.border?.right.strokeColor || "#000000");
      this.doc.line(pt.x + this.size.width, pt.y, pt.x + this.size.width, pt.y + this.size.height);
    }
    if (this.options?.border?.top) {
      this.doc.setDrawColor(this.options?.border?.top.strokeColor || "#000000");
      this.doc.line(pt.x, pt.y, pt.x + this.size.width, pt.y);
    }
    if (this.options?.border?.bottom) {
      this.doc.setDrawColor(this.options?.border?.bottom.strokeColor || "#000000");
      this.doc.line(pt.x, pt.y + this.size.height, pt.x + this.size.width, pt.y + this.size.height);
    }
  }
}
