import jsPDF from 'jspdf';
import type { IPDFTextOptions } from '../interfaces/IPDF.mjs';
import { PDFBoxElement } from './PDFLayoutBox.mjs';
import { PDFTextElement } from './PDFText.mjs';


export const PDFField = (doc: jsPDF, options: {
  title: string;
  value: string;
  fixedWidth: number;
  titleWidth: number;
  titleOptions: IPDFTextOptions;
  valueOptions: IPDFTextOptions;
}) => {
  const box = new PDFBoxElement(doc, {
    fixedWidth: options.fixedWidth,
  });

  const title = new PDFTextElement(doc, Object.assign({
    text: options.title,
    fixedWidth: options.titleWidth,
    weight: 'bold',
    pts: 10,
  }, options.titleOptions));
  title.recalculate();
  box.add(title);

  const value = new PDFTextElement(doc, Object.assign({
    text: options.value,
    fixedWidth: options.fixedWidth - options.titleWidth,
    weight: 'normal',
    pts: 10,
  }, options.valueOptions));
  value.localPosition.x = options.titleWidth;
  value.recalculate();
  box.add(value);

  box.fixedHeight = Math.max(title.size.height, value.size.height);
  box.recalculate();
  return box;
}