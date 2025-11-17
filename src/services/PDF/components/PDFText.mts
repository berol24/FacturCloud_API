import jsPDF from 'jspdf';
import type { TextOptionsLight } from 'jspdf';

import { PDFBoxElement } from './PDFLayoutBox.mjs';
import type { IPDFTextOptions } from '../interfaces/IPDF.mjs';
import type { PDFCoordinate } from './PDFUnits.mjs';

export class PDFTextElement extends PDFBoxElement {

  public options: IPDFTextOptions = {};

  constructor(protected doc: jsPDF, options?: IPDFTextOptions) {
    super(doc, options);

    this.options = Object.assign({}, {
      text: "",
      pts: 10,
      weight: "normal",
      baseline: 'top',
      align: 'left',
      color: '#000000'
    }, 
    options || {});    
  }

  static precalculateUnwrappedWidth(doc: jsPDF, text: string, options: {
    weight?: string|undefined,
    pts?: number|undefined,
    addError?: number
  }) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    doc.setFont(undefined as any, options.weight);
    doc.setFontSize(options.pts ?? 10);
    return (doc.getTextDimensions(text)).w + (options.addError ?? 0);
  }

  recalculate() {
    const fixedWidth = this.fixedSize.width || -1;
    const fixedHeight = this.fixedSize.height || -1;
    this.doc.setFont('Helvetica', this.options.fontWeight);
    this.doc.setFontSize(this.options.pts ?? 10);
    const size = this.doc.getTextDimensions(this.options.text || '', {
      maxWidth: (fixedWidth > 0 ? fixedWidth : undefined)
    } as { maxWidth?: number });
    
    
    
    if (fixedWidth < 0) {
      this.size.width = size.w;
      this.size.width += ((this.padding?.left || 0) + (this.padding?.right || 0));  
    }

    if (fixedHeight < 0) {
      this.size.height = size.h;
      this.size.height += (this.padding?.top || 0) + (this.padding?.bottom || 0);
    }    
  }

  protected drawSelf(pt: PDFCoordinate) {   
    const fixedWidth = this.fixedSize.width || -1;
    const fixedHeight = this.fixedSize.height || -1;
    const innerWidth = fixedWidth - ((this.padding?.left || 0) + (this.padding?.right || 0));
    const innerHeight = fixedHeight - ((this.padding?.top || 0) + (this.padding?.bottom || 0));
    super.drawSelf(pt);

    pt.x += (this.padding?.left || 0);
    pt.y += (this.padding?.top || 0);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.doc.setFont(undefined as any, this.options.fontStyle || 'normal', this.options.fontWeight || 'normal');
    this.doc.setFontSize(this.options.pts ?? 10);   
    this.doc.setTextColor(this.options.color || '#000000');
    let txt = this.options.text || '';
    if (fixedWidth > 0) {
      txt = this.doc.splitTextToSize(this.options.text || '', innerWidth);
    }

    switch (this.options.align) {
      case 'right':
        pt.x += innerWidth;
        break;
      case 'center':
        pt.x += innerWidth * 0.5;
        break;
    }

    switch (this.options.baseline) {
      case 'bottom':
        pt.y += innerHeight;
        break;
      case 'middle':
        pt.y += innerHeight * 0.5;
        break;
    }


    this.doc.text(txt, pt.x, pt.y, {
      baseline: this.options.baseline,
      align: this.options.align,      
    } as TextOptionsLight);

    const contentHeight = this.size.height - ((this.padding?.top || 0) + (this.padding?.bottom || 0));

    if (this.options.url) {
      let top = pt.y;
      switch (this.options?.baseline) {
        case 'bottom':
          top = pt.y - contentHeight;
          break;
        case 'middle':
          top = pt.y - (contentHeight / 2.0);
          break;
      }

      this.doc.link(pt.x, top, this.size.width, this.size.height, {
        url: this.options.url
      })
    }

    if (this.options?.underline) {
      let top = pt.y;
      switch (this.options?.baseline) {
        case 'top':
          top = pt.y + contentHeight;
          break;
        case 'middle':
          top = pt.y + contentHeight / 2.0;
          break;
      }

      this.doc.setDrawColor(this.options.color || '#000000');
      this.doc.line(pt.x, top, pt.x + this.size.width, top);
    }
  }
}
