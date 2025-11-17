
export interface IPDFElementPadding {
  top?: number|undefined;
  bottom?: number|undefined;
  left?: number|undefined;
  right?: number|undefined;
}

export interface IPDFElementOptions {
  fixedWidth?: number|undefined;  
  fixedHeight?: number|undefined;
  padding?: IPDFElementPadding|undefined;
}

export interface IPDFBorderOptions {
  width?: number|undefined;
  strokeColor?: string|undefined;
}

export interface IPDFBoxOptions extends IPDFElementOptions {
  background?: string|undefined;
  strokeColor?: string|undefined;
  style? : 'S'|'F'|'DF'|'FD'|undefined;
  border?: {
    left?: IPDFBorderOptions|undefined;
    top?: IPDFBorderOptions|undefined;
    bottom?: IPDFBorderOptions|undefined;
    right?: IPDFBorderOptions|undefined;
  }|undefined
}

export interface IPDFLineOptions extends IPDFElementOptions {
  color?: string|undefined;
}

export type PDFFontName =  'helvetica';

export interface IPDFTextOptions extends IPDFBoxOptions {
  text?: string|undefined;
  pts?: number|undefined;
  fontWeight?:'normal'|'bold'|undefined;
  fontStyle?: 'normal'|'italic'|undefined;
  underline?: boolean|undefined;
  color?: string|undefined;
  baseline?: 'top'|'bottom'|'middle'|undefined;
  align?: 'left'|'center'|'right'|'justify'|undefined;
  url?: string|undefined;
}


export interface IPDFBookProperties {
  title?: string|undefined;
  subject?: string|undefined;
  author?: string|undefined;
  keywords?: string|undefined;
  creator?: string|undefined;
  creationDate?: Date|undefined;
  fileId?: string|undefined;
}

export interface IPDFBookOptions {
  properties?: IPDFBookProperties|undefined;
}
