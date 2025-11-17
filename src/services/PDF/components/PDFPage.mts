import jsPDF from 'jspdf';
import type { IPDFBookOptions } from '../interfaces/IPDF.mjs';
import { PDF_ORIENTATION_PORTRAIT, type IPDFOrientationValues, type IPDFPageOptions } from '../interfaces/IPDFPage.mjs';
import { PDFBoxElement } from './PDFLayoutBox.mjs';
import { PDFLayoutElement } from './PDFLayoutElement.mjs';
import { PDFCoordinate } from './PDFUnits.mjs';



export class PDFPage {
  private _orientationValues: IPDFOrientationValues;
  private _page: PDFBoxElement;

  constructor(private doc: jsPDF, private options?: IPDFPageOptions) {
    this._orientationValues =  PDF_ORIENTATION_PORTRAIT;

    this._page = new PDFBoxElement(doc, {
      fixedWidth: this._orientationValues.INNER_WIDTH,
      fixedHeight: this._orientationValues.INNER_HEIGHT
    });
    
  }

  get content() {
    return this._page;
  }

  get top() {
    return this._orientationValues.TOP_MARGIN;
  }

  get left() {
    return this._orientationValues.LEFT_MARGIN;
  }

  get topLeft() {
    return new PDFCoordinate(this.left, this.top);
  }

  get bottomLeft() {
    return new PDFCoordinate(this.left, this.bottom);
  }

  get right() {
    return this._orientationValues.PAGE_WIDTH - this._orientationValues.RIGHT_MARGIN;
  }

  get bottom() {
    return this._orientationValues.PAGE_HEIGHT - this._orientationValues.BOTTOM_MARGIN;
  }

  get width() {
    return this._orientationValues.INNER_WIDTH;
  }

  get height() {
    return this._orientationValues.INNER_HEIGHT;
  }

  get contentHeight() {
    this._page.fitHeightToContent();

    this._page.fixedHeight = this._page.size.height;
    this._page.fixedWidth = this.width;

    return this._page.size.height;
  }

  get orientationValues() {
    return this._orientationValues;
  }
  
  willFitVertically(block: PDFLayoutElement) {
    return  this.hasRemainingHeight(block.size.height);
  }

  hasRemainingHeight(height: number) {
    return  (height + this.contentHeight) < this.height;
  }

  async render(
    _ctx: { 
    options?: IPDFBookOptions 
  }) {

    this._page.recalculate();
    this._page.render(this.topLeft);
  }  
}
