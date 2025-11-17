import jsPDF from "jspdf";
import type { PDFFontName } from "../interfaces/IPDF.mjs";
import { HELVETICA_BOLD_ITALIC_FONT } from "./helvetica/helvatica-bold-italic.mjs";
import { HELVETICA_BOLD_FONT } from "./helvetica/helvetica-bold.mjs";
import { HELVETICA_ITALIC_FONT } from './helvetica/helvetica-italic.mjs';
import { HELVETICA_FONT } from "./helvetica/helvetica-normal.mjs";

export class PDFFontEmbed {

  static embed(doc: jsPDF, font: PDFFontName) {

    switch (font) {
      case 'helvetica':
        this.embedHelvetica(doc);
        break;
      default:
        console.log('Unknown font: ' + font);
        this.embedHelvetica(doc);
        break;
    }

  }

  private static embedHelvetica(doc: jsPDF) {
    doc.addFileToVFS('helvetica-normal.ttf', HELVETICA_FONT);
    doc.addFont('helvetica-normal.ttf', 'Helvetica', 'normal');
    doc.addFont('helvetica-normal.ttf', 'helvetica', 'normal');

    doc.addFileToVFS('helvetica-bold.ttf', HELVETICA_BOLD_FONT);
    doc.addFont('helvetica-bold.ttf', 'helvetica', 'bold');

    doc.addFileToVFS('helvetica-oblique.ttf', HELVETICA_ITALIC_FONT);
    doc.addFont('helvetica-oblique.ttf', 'helvetica', 'italic');

    doc.addFileToVFS('helvetica-bold-oblique.ttf', HELVETICA_BOLD_ITALIC_FONT);
    doc.addFont('helvetica-bold-oblique.ttf', 'helvetica', 'bolditalic');
  }



}