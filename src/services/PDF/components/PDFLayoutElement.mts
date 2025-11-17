import { PDFCoordinate, PDFSize } from './PDFUnits.mjs';
import type { IPDFElementPadding, IPDFElementOptions } from '../interfaces/IPDF.mjs';
import jsPDF from 'jspdf';

export class PDFLayoutElement {

  public localPosition: PDFCoordinate = new PDFCoordinate(0, 0);
  public fixedSize = new PDFSize(0, 0);
  public size: PDFSize = new PDFSize(0, 0);
  public padding: IPDFElementPadding;
  public meta: {
    isEmptyLine?: boolean;
    isLineBreak?: boolean;
  } = {};

  protected _children: PDFLayoutElement[] = [];

  constructor(protected doc: jsPDF, options?: IPDFElementOptions) {
    this.size = new PDFSize(options?.fixedWidth || 0, options?.fixedHeight || 0);
    this.fixedSize = new PDFSize(options?.fixedWidth || 0, options?.fixedHeight || 0);
    this.padding = Object.assign({}, { top: 0, bottom: 0, left: 0, right: 0 }, options?.padding);
  }

  set fixedHeight(val: number) {
    this.size.height = val;
    this.fixedSize.height = val;
  }

  get fixedHeight() {
    return this.fixedSize.height;
  }

  set fixedWidth(val: number) {
    this.size.width = val;
    this.fixedSize.width = val;
  }

  get fixedWidth() {
    return this.fixedSize.width;
  }


  get children() {
    return this._children;
  }

  add(child: PDFLayoutElement) {
    this._children.push(child);
  }

  get hasChildren() {
    return this._children.length > 0;
  }

  render(cursor: PDFCoordinate) {   
    const pt = cursor.add(this.localPosition);    
    this.drawSelf(pt);

    pt.x += (this.padding?.left || 0);
    pt.y += (this.padding?.top || 0);

    this.renderChildren(pt);
  }

  protected drawSelf(_pt: PDFCoordinate) {
    
  }

  private renderChildren(pt: PDFCoordinate) {
    for (const child of this._children) {
      child.render(pt)
    }
  }

  recalculate() {
    this.recalculateChildren();    
  }

  protected recalculateChildren() {
    for (const child of this._children) {
      child.recalculate();
    }        
  }

  fitHeightToContent() {
    this.recalculate();
    let height = 0;
    this.children.forEach(
      (child) => {
        const max = child.localPosition.y + child.size.height;
        if (max > height) {
          height = max;
        }
      }
    );
    this.size.height = height + ((this.padding?.bottom || 0) + (this.padding?.top || 0));
  }
}