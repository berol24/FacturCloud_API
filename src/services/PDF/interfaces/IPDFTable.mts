// --- TABLE ---

import type { PDFFontName } from "./IPDF.mjs";

export interface IPDFTableRender {
  font?: PDFFontName;
  pts?: number;
  color?: string;
  weight?: string;
  background?: string;
  lineColor?: string;
}

export interface IHorizontalPadding {
  left?: number;
  right?: number;
}

export interface IVerticalPadding {
  top?: number;
  bottom?: number;
}
 
export type IPadding =  IHorizontalPadding & IVerticalPadding;

export interface IPDFTableContent {
  type: 'string';
  strValue?: string;
  render?: IPDFTableRender|undefined;
  leftIndent?: number;
}

export interface IPDFTableCell {
  content: IPDFTableContent[];
  render?: IPDFTableRender,
}

export interface IPDFTableOptions {
  columns: number,
  render: IPDFTableRender,
  header?: {
    render?: IPDFTableRender,      
    padding?: IVerticalPadding;
  },
  linePadding?: IPadding;

  estimateWidthError?: number

}
