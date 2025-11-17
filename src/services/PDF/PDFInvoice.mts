import { PDFBook } from "./components/PDFBook.mjs";
import { PDFField } from "./components/PDFField.mjs";
import { PDFLayoutElement } from "./components/PDFLayoutElement.mjs";
import type { PDFPage } from "./components/PDFPage.mjs";
import { PDFTable } from "./components/PDFTable.js";
import { PDFTextElement } from "./components/PDFText.mjs";
import { PDFCoordinate } from "./components/PDFUnits.mjs";
import { PDFVerticalLayoutElement } from "./components/PDFVerticalLayout.mjs";
import type { IPDFTextOptions } from "./interfaces/IPDF.mjs";
import type { IPDFInvoiceArticle, IPDFInvoiceDocument, IPDFInvoiceInfoField, IPDFInvoiceTotals, IPDFTableHeaders } from "./interfaces/IPDFInvoice.mjs";
import type { IPDFTableCell } from "./interfaces/IPDFTable.mjs";


const SETTINGS = {
  font: 'helvetica',
  companyTitleColor: "#000000",
  emphasisBackground: "#cccccc",
  emphasisForeground: "#000000",
  tableHeaderBackground: "#000000",
  tableHeaderForeground: "#ffffff",
  bottomBackground: "#cccccc",
  bottomForeground: "#444444",
  footerColor: "#888888",
  lineColor: "#cccccc"
}

export class PDFInvoice {

  private book: PDFBook;
  private page: PDFPage;

  constructor(private invoice: IPDFInvoiceDocument) {

    this.book = new PDFBook({});
    this.page = this.book.addPage();

  }


  async render() {
    const top = await this.top();
    this.page.content.add(top);

    // SUBJECT
    if (this.invoice.subject) {
      const title = this.subject(this.invoice.subject, this.page.width);
      title.localPosition.y = top.size.height;
      this.page.content.add(title);
    }

    // ACTIONS... note, this may change the this.page reference!
    if (this.invoice.tableHeadings) {
      // Will automatically position from end of last content
      await this.table(this.invoice.tableHeadings, this.invoice.articles);
    }


    // TOTALS AND DESCRIPTION (same row)
    this.totalsAndDescription();


    // SIGNATURE AND BOTTOM BLOCK
    this.endDoc();


    await this.book.render();
  }

  async toUriString() {
    return this.book.pdfDoc.output('datauristring');
  }

  async toArray() {
    return this.book.pdfDoc.output('arraybuffer');
  }

  async toBlob() {
    return this.book.pdfDoc.output('blob');
  }

  private async top() {
    // TOP Section 
    const header = new PDFLayoutElement(this.book.pdfDoc, {
      fixedWidth: this.page.width
    });

    const left = await this.leftHeaderColumn(header.size.width * 0.5);
    if (left) {
      left.localPosition = new PDFCoordinate(0, 0);
      header.add(left);
    }

    const rightWidth = header.size.width * 0.4;
    const right = await this.rightHeaderColumn(rightWidth);
    right.localPosition = new PDFCoordinate(header.size.width - rightWidth, 0);
    header.add(right);

    header.fitHeightToContent();

    return header;
  }

  private addLines(options: {
    lines: string[] | undefined,
    beforeEachLineSpace?: number,
    afterAllLineSpace?: number
    beforeAllLineSpace?: number
    textOptions: IPDFTextOptions,
    column: PDFVerticalLayoutElement
  }) {
    const cleanLines = (options.lines || []).filter(l => !!l).map(l => l.trim()).filter(l => !!l);
    if (cleanLines.length > 0) {
      // Have lines, insert a space
      if (options.beforeAllLineSpace) {
        options.column.space(options.beforeAllLineSpace);
      }

      for (const line of cleanLines) {
        // Insert a space before each line
        if (options.beforeEachLineSpace) {
          options.column.space(options.beforeEachLineSpace);
        }
        const text = new PDFTextElement(this.book.pdfDoc, Object.assign(options.textOptions, {
          fixedWidth: options.column.size.width,
          text: line || '',
        }));
        options.column.add(text);
      }

      // Insert a space after all
      if (options.afterAllLineSpace) {
        options.column.space(options.afterAllLineSpace);
      }
    }
  }

  private async leftHeaderColumn(width: number) {
    const column = new PDFVerticalLayoutElement(this.book.pdfDoc, { fixedWidth: width });

    const from = this.invoice.from;
    if (!from) { return; }


    if (from.name) {
      const title = new PDFTextElement(this.book.pdfDoc, {
        fixedWidth: width,
        text: from.name,
        fontWeight: 'bold',
        pts: 12,
      })
      column.add(title);
    }

    // Extra lines concerning the from company
    this.addLines({
      lines: from.lines,
      beforeEachLineSpace: 1,
      textOptions: {
        pts: 10
      },
      column: column
    });

    const contact = from.contact;
    if (contact) {
      column.space(3);
      if (contact.title) {
        const text = new PDFTextElement(this.book.pdfDoc, {
          fixedWidth: width,
          text: contact.title || '',
          pts: 10,
          fontWeight: 'bold',
        });
        column.add(text);
      }

      this.addLines({
        lines: contact.lines,
        beforeEachLineSpace: 1,
        textOptions: {
          pts: 10
        },
        column: column
      });

      if (contact.email) {
        column.space(1);
        const email = new PDFTextElement(this.book.pdfDoc, {
          text: contact.email || '',
          pts: 10,
          url: "mailto:" + contact.email,
        });
        column.add(email);
      }

      if (contact.tel) {
        column.space(1);
        const tel = new PDFTextElement(this.book.pdfDoc, {
          fixedWidth: width,
          text: contact.tel || '',
          pts: 10,
        });
        column.add(tel);
      }
    }

    column.recalculate();
    return column;
  }

  private addField(column: PDFVerticalLayoutElement, info: IPDFInvoiceInfoField) {
    column.space(1);
    const field = PDFField(this.book.pdfDoc, {
      title: info.title,
      value: info.value,
      fixedWidth: column.fixedWidth,
      titleWidth: column.fixedWidth * 0.5,
      titleOptions: {},
      valueOptions: { align: 'right' },
    });
    column.add(field);
  }

  private async rightHeaderColumn(width: number) {
    const column = new PDFVerticalLayoutElement(this.book.pdfDoc, { fixedWidth: width });

    const title = new PDFTextElement(this.book.pdfDoc, {
      fixedWidth: width,
      fixedHeight: 15,
      text: this.invoice.title,
      fontWeight: 'bold',
      pts: 30,
      baseline: 'middle',
    })
    column.add(title);
    column.space(3);



    if (this.invoice.number) {
      this.addField(column, this.invoice.number);
    }
    if (this.invoice.date) {
      this.addField(column, this.invoice.date);
    }
    if (this.invoice.dueDate) {
      this.addField(column, this.invoice.dueDate);
    }


    const to = this.invoice.to;
    if (to) {
      column.space(3);
      if (to.name) {
        const titleEl = new PDFTextElement(this.book.pdfDoc, {
          text: to.name,
          fixedWidth: width,
          fontWeight: 'bold',
          pts: 10,
        });
        column.add(titleEl);
      }

      this.addLines({
        lines: to.lines,
        beforeEachLineSpace: 1,
        textOptions: {
          pts: 10
        },
        column: column
      });

      if (to.contact) {

        if (to.contact?.lines) {
          this.addLines({
            lines: to.contact.lines,
            beforeEachLineSpace: 1,
            textOptions: {
              pts: 10
            },
            column: column
          });
        }

        if (to.contact?.email) {
          column.space(1);
          const email = new PDFTextElement(this.book.pdfDoc, {
            text: to.contact.email || '',
            pts: 10,
            url: "mailto:" + to.contact.email,
            fixedWidth: width
          });
          column.add(email);
        }

        if (to.contact?.tel) {
          column.space(1);
          const tel = new PDFTextElement(this.book.pdfDoc, {
            fixedWidth: width,
            text: to.contact.tel || '',
            pts: 10,
          });
          column.add(tel);
        }
      }
    }

    if (this.invoice.siret) {
      this.addField(column, this.invoice.siret);
    }
    if (this.invoice.taxNumber) {
      this.addField(column, this.invoice.taxNumber);
    }



    column.recalculate();
    return column;
  }

  private subject(title: string, width: number) {
    const outer = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: width,
    });

    outer.space(5);
    const txt = new PDFTextElement(this.book.pdfDoc, {
      fixedWidth: outer.size.width,
      text: title,
      pts: 10,
      background: SETTINGS.emphasisBackground,
      color: SETTINGS.emphasisForeground,
      padding: {
        top: 3,
        bottom: 3,
        left: 3,
        right: 3
      },
    });
    outer.add(txt);

    return outer;
  }


  private async table(headings: IPDFTableHeaders, articles?: IPDFInvoiceArticle[]) {

    const headers = (
      [
        headings.name,
        headings.quantity,
        headings.price,
        headings.vat,
        headings.vatAmount,
        headings.total
      ]
    );

    const pdfTable = new PDFTable(this.book.pdfDoc, {
      columns: headers.length,
      render: {
        pts: 10,
        lineColor: SETTINGS.lineColor
      },
      header: {
        render: {
          background: SETTINGS.tableHeaderBackground,
          color: SETTINGS.tableHeaderForeground
        },
        padding: {
          top: 3,
          bottom: 3
        }
      },
      linePadding: {
        left: 3,
        right: 3,
        top: 5,
        bottom: 5
      },
      estimateWidthError: 1
    });

    pdfTable.addHeader(headers);

    const addTableRowCells = (options: {
      name: string;
      quantity: string;
      price: string;
      vat: string;
      vatAmount: string;
      total: string;
      leftIndent?: number;
      padding: {
        top: number,
        bottom: number,
      }
    }) => {
      const cols: IPDFTableCell[] = [];


      // Designation
      const desCol: IPDFTableCell = {
        content: [{
          type: 'string',
          strValue: (options.name || "").trim()
        }]
      }
      cols.push(desCol)

      // Quantity
      cols.push({
        content: [{ type: 'string', strValue: (options.quantity || "").trim() }]
      })

      // Price
      cols.push({
        content: [{ type: 'string', strValue: (options.price || "").trim() }]
      })

      // VAT
      cols.push({
        content: [{ type: 'string', strValue: (options.vat || "").trim() }]
      });
      cols.push({
        content: [{ type: 'string', strValue: (options.vatAmount || "").trim() }]
      });

      // TOTAL      
      cols.push({
        content: [{ type: 'string', strValue: (options.total || "").trim() }]
      })

      // 
      pdfTable.addRow(cols, {
        padding: options.padding,
        leftIndent: options.leftIndent
      });
    }

    // ADD CONTENT TO TABLE
    for (const article of (articles || [])) {
      addTableRowCells({
        name: article.name || '',
        quantity: article.quantity || '',
        price: article.price || '',
        vat: article.vat || '',
        vatAmount: article.vatAmount || '',
        total: article.total || '',
        padding: {
          top: 5,
          bottom: 5
        }
      });
      pdfTable.addLine();
    }


    this.page = await pdfTable.render(this.page, this.book);

  }

  private totals(data: IPDFInvoiceTotals, width: number) {

    const block = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: width
    });

    const addline = (options: {
      title: string;
      value: string;
      paddingV: number;
      paddingH: number;
      pts?: number;
      background?: string;
      valueWeight?: 'normal' | 'bold';
      color?: string;
    }) => {

      const line = new PDFVerticalLayoutElement(this.book.pdfDoc, {
        fixedWidth: block.size.width,
        padding: {
          top: options.paddingV,
          bottom: options.paddingV,
          right: options.paddingH,
          left: options.paddingH,
        },
        background: options.background
      });
      const innerWidth = line.size.width - options.paddingH * 2;
      const field = PDFField(this.book.pdfDoc, {
        title: options.title,
        value: options.value,
        fixedWidth: innerWidth,
        titleWidth: innerWidth * 0.65,
        titleOptions: { pts: options.pts ?? 12, color: options.color },
        valueOptions: { pts: options.pts ?? 12, align: 'right', fontWeight: options.valueWeight, color: options.color },
      });
      line.add(field);

      return line;
    }

    block.space(5);

    block.add(addline({
      paddingH: 3,
      paddingV: 2,
      title: data.totalHt.title,
      value: data.totalHt.value
    }));

    block.add(addline({
      paddingH: 3,
      paddingV: 2,
      title: data.totalVat.title,
      value: data.totalVat.value
    }));

    block.add(addline({
      paddingH: 3,
      paddingV: 2,
      title: data.total.title,
      value: data.total.value,
      background: SETTINGS.emphasisBackground,
      color: SETTINGS.emphasisForeground,
      valueWeight: 'bold'
    }));

    block.recalculate();


    return block;

  }

  private description(text: string[], width: number) {

    const block = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: width
    });

    block.space(5);

    const inner = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: block.size.width,
      strokeColor: SETTINGS.lineColor,
      style: 'S'
    });
    block.add(inner);


    inner.add(new PDFTextElement(this.book.pdfDoc, {
      fixedWidth: inner.size.width,
      text: text.join('\n'),
      padding: {
        left: 3,
        right: 3,
        top: 3,
        bottom: 3
      },
    }));

    inner.space(3);

    block.recalculate();

    return block;
  }

  private totalsAndDescription() {
    // TOTALS + DESCRIPTION
    let summary: PDFLayoutElement | undefined;
    let description: PDFLayoutElement | undefined;

    let maxHeight = 0;
    if (this.invoice.totals) {
      summary = this.totals(this.invoice.totals, this.page.width * 0.45);
      maxHeight = summary.size.height;
    }

    if (this.invoice.description && Array.isArray(this.invoice.description)) {
      description = this.description(this.invoice.description, this.page.width * 0.5);
      if (description.size.height > maxHeight) {
        maxHeight = description.size.height;
      }
    }

    // Totals and description share horizontal line, find max vertical used space, and add a page if necessary
    if (!this.page.hasRemainingHeight(maxHeight)) {
      this.page = this.book.addPage();
    }

    // Position the description and totals according to page and page-content
    const currentHeight = this.page.contentHeight;
    if (summary) {
      summary.localPosition = new PDFCoordinate(this.page.width - summary.size.width, currentHeight);
      this.page.content.add(summary);
    }
    if (description) {
      description.localPosition = new PDFCoordinate(0, currentHeight);
      this.page.content.add(description);
    }
  }



  private payment(text: string[], width: number) {
    const block = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: width,
    });

    block.space(5);

    const inner = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: block.size.width,
      background: SETTINGS.bottomBackground,
    });
    block.add(inner);


    inner.add(new PDFTextElement(this.book.pdfDoc, {
      fixedWidth: inner.size.width,
      text: text.join('\n'),
      padding: {
        left: 3,
        right: 3,
        top: 3,
        bottom: 3
      },
      pts: 9,
      color: SETTINGS.bottomForeground
    }));

    block.recalculate();

    return block;
  }

  private bottom(text: string[], width: number) {
    const block = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: width,
    });

    block.space(5);

    const inner = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: block.size.width,
      background: SETTINGS.bottomBackground,
    });
    block.add(inner);


    inner.add(new PDFTextElement(this.book.pdfDoc, {
      fixedWidth: inner.size.width,
      text: text.join('\n'),
      padding: {
        left: 3,
        right: 3,
        top: 3,
        bottom: 3
      },
      pts: 9,
      color: SETTINGS.bottomForeground
    }));

    block.recalculate();

    return block;
  }

  private endDoc() {
    const bottom = new PDFVerticalLayoutElement(this.book.pdfDoc, {
      fixedWidth: this.page.width
    });

    if (this.invoice.payment && Array.isArray(this.invoice.payment)) {
      bottom.add(this.payment(this.invoice.payment || [], this.page.width));
    }

    if (this.invoice.bottom && Array.isArray(this.invoice.bottom)) {
      bottom.add(this.bottom(this.invoice.bottom || [], this.page.width));
    }
    bottom.recalculate();
    if (!this.page.willFitVertically(bottom)) {
      this.page = this.book.addPage();
    }
    bottom.localPosition = new PDFCoordinate(0, this.page.height - bottom.size.height);
    this.page.content.add(bottom);
  }


}