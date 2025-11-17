import jsPDF from 'jspdf';
import type { IPDFBoxOptions } from '../interfaces/IPDF.mjs';
import { PDFBoxElement } from './PDFLayoutBox.mjs';
import { PDFLayoutElement } from './PDFLayoutElement.mjs';

export class PDFVerticalLayoutElement extends PDFBoxElement {
  constructor(protected doc: jsPDF, options?: IPDFBoxOptions) {
    super(doc, options);
  }

  recalculate() {
    super.recalculateChildren();    
    let y = 0;
    for (const child of this._children) {
      child.localPosition.y = y;            
      y += child.size.height
    }
    
    this.size.height = y + ((this.padding?.top || 0) + (this.padding?.bottom || 0))
  }

  space(mm: number) {
    this.add(new PDFLayoutElement(this.doc, {      
      fixedHeight: mm
    }))
  }
}