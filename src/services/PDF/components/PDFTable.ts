import jsPDF from "jspdf";
import type { IPadding, IPDFTableCell, IPDFTableOptions, IVerticalPadding } from "../interfaces/IPDFTable.mjs";
import type { PDFBook } from "./PDFBook.mjs";
import { PDFBoxElement } from "./PDFLayoutBox.mjs";
import type { PDFLayoutElement } from "./PDFLayoutElement.mjs";
import { PDFHorizontalLineElement } from "./PDFLine.mjs";
import type { PDFPage } from "./PDFPage.mjs";
import { PDFTextElement } from "./PDFText.mjs";
import { PDFCoordinate } from "./PDFUnits.mjs";
import { PDFVerticalLayoutElement } from "./PDFVerticalLayout.mjs";


interface ITableBox {
  x: number;
  width: number;
}

interface ITableRow {
  type: 'data' | 'line';
  data?: IPDFTableCell[] | undefined;
  padding?: IVerticalPadding | undefined;
  leftIndent?: number | undefined;
}

export class PDFTable {

  private headers: IPDFTableCell[] | undefined;
  private rows: ITableRow[];

  constructor(protected doc: jsPDF, protected options: IPDFTableOptions) {
    this.rows = [];
  }


  addHeader(columns: (string | undefined)[]) {
    if (!this.options.header) { return; }
    this.headers = [];
    for (let i = 0; i < columns.length && i < this.options.columns; ++i) {
      this.headers.push({
        content: [
          {
            type: 'string',
            strValue: columns[i] || "",
            render: this.options?.header?.render
          }
        ],
      });
    }
  }

  addRow(row: IPDFTableCell[], options?: {
    padding?: IPadding|undefined,
    leftIndent?: number|undefined
  }) {
    const r: IPDFTableCell[] = [];
    for (let i = 0; i < row.length && i < this.options.columns; ++i) {
      r.push(row[i]!);
    }
    this.rows.push({
      type: 'data',
      data: r,
      padding: options?.padding,
      leftIndent: options?.leftIndent
    });
  }

  addLine() {
    this.rows.push({
      type: 'line'
    })
  }

  /**
   * Progressively adds the full-width table to the page, 
   * will automatically add pages if the table is too long for one page
   * @param page 
   * @param book 
   * @return The final page added
   */
  async render(page: PDFPage, book: PDFBook) {
    // Add the table to the page
    let table = new PDFVerticalLayoutElement(this.doc, {
      fixedWidth: page.width,
    });

    table.localPosition = new PDFCoordinate(0, page.contentHeight);
    // Add space above
    table.space(5);

    page.content.add(table);

    const boxes = this.calculateColumnWidths(table, {
      padding: {            // Outer padding for all table content
        left: this.options.linePadding?.left ?? 0,
        right: this.options.linePadding?.right ?? 0,
      },
      columnPadding: 2      // Break between columns
    });

    // ADD THE HEADER ROW
    if (this.headers) {
      const header = new PDFBoxElement(this.doc, {
        fixedWidth: table.size.width,
        background: this.options.header?.render?.background || this.options.render?.background,
        padding: {
          left: this.options.linePadding?.left ?? 0,
          right: this.options.linePadding?.right ?? 0,
        }
      });
      table.add(header);

      await this.renderTableRow({
        container: header,
        columns: this.headers,
        boxes: boxes,
        padding: {
          top: this.options.header?.padding?.top ?? this.options.linePadding?.top ?? 0,
          bottom: this.options.header?.padding?.bottom ?? this.options.linePadding?.bottom ?? 0,
        },
      });
    }

    // ADD THE CONTENT
    for (const element of this.rows) {

      switch (element.type) {
        case 'data': {
          const row = new PDFBoxElement(this.doc, {
            fixedWidth: table.size.width,
            padding: {
              left: this.options.linePadding?.left ?? 0,
              right: this.options.linePadding?.right ?? 0,
            }
          });
          await this.renderTableRow({
            container: row,
            columns: element.data || [],
            boxes: boxes,
            padding: {
              top: element.padding?.top ?? this.options.linePadding?.top ?? 0,
              bottom: element.padding?.bottom ?? this.options.linePadding?.bottom ?? 0,
            },
            leftIndent: element.leftIndent
          });

          // HANDLE ADDING NEW PAGE IF NECESSARY
          if (!page.willFitVertically(row)) {
            // Add a new page to the book
            page = book.addPage();

            // Start a new table, that will be on a new page
            table = new PDFVerticalLayoutElement(book.pdfDoc, {
              fixedWidth: page.width,
            });
            table.localPosition = new PDFCoordinate(0, page.contentHeight);

            // Add this table to the page
            page.content.add(table);
          }

          table.add(row);
          table.recalculate();
          break;
        }
        case 'line': {
          const line = new PDFHorizontalLineElement(this.doc, {
            fixedWidth: table.size.width,
            color: this.options.render.lineColor
          });
          table.add(line);
          table.recalculate();
        }

      }



    }

    table.recalculate();

    return page;
  }




  private calculateColumnWidths(container: PDFLayoutElement, options: {
    padding: { left: number, right: number },
    columnPadding: number
  }) {
    const innerWidth = container.fixedWidth - ((options.padding?.left || 0) + (options.padding?.right || 0));

    const widths: number[] = [];
    // Initialize all column widths
    for (let i = 0; i < this.options.columns; ++i) {
      widths.push(-1);
    }

    // Include headers in calculation
    if (this.headers) {
      for (let i = 0; i < this.headers.length && i < widths.length; ++i) {
        const firstStr = this.headers[i]!.content.find(c => c.type === 'string');
        if (firstStr) {
          const dims = (PDFTextElement.precalculateUnwrappedWidth(this.doc, firstStr.strValue || '', {
            pts: this.headers[i]!.render?.pts ?? this.options.header?.render?.pts ?? this.options?.render.pts ?? 10,
            weight: this.headers[i]!.render?.weight || this.options.header?.render?.weight || this.options?.render.weight
          })) + (this.options.estimateWidthError ?? 0);
          if (dims > widths[i]!) {
            widths[i] = dims;
          }
        }
      }
    }

    // Go over entire table contents, calculating the max column widths

    for (const element of this.rows) {
      if (element.type === 'data') {
        const cols = element.data || [];
        for (let i = 0; i < cols.length && i < widths.length; ++i) {
          const col = cols[i]!;

          // Inside the cell is a vertical list of 1 or more items
          let inner = -1;
          for (const content of col.content) {

            if (content.type === 'string') {
              const w = (PDFTextElement.precalculateUnwrappedWidth(this.doc, content.strValue || '', {
                pts: content.render?.pts ?? this.options?.render.pts ?? 10,
                weight: content.render?.weight || this.options?.render.weight
              })) + (this.options.estimateWidthError ?? 0) + (element.leftIndent ?? 0) + (content.leftIndent ?? 0);
              if (w > inner) {
                inner = w;
              }
            }
            // @todo: Cannot calculate the width of richtext which must be bound by a fixed width
          }

          if (inner > widths[i]!) {
            widths[i] = inner;
          }
        }
      }
    }

    const boxes: ITableBox[] = widths.map(w => {
      return {
        x: 0,
        width: w
      }
    });
    let current = innerWidth;
    for (let i = widths.length - 1; i > 0; --i) {
      boxes[i] = {
        x: current - widths[i]!,
        width: widths[i]!
      };
      current = current - widths[i]! - options.columnPadding;
    }
    boxes[0]!.width = boxes[1]!.x - options.columnPadding;

    return boxes;
  }

  private async renderTableRow(options: {
    container: PDFLayoutElement;
    columns: IPDFTableCell[];
    boxes: ITableBox[];
    leftIndent?: number | undefined;
    padding: IVerticalPadding
  }) {

    for (let i = 0; i < options.columns.length && i < options.boxes.length; ++i) {
      const cell = new PDFVerticalLayoutElement(this.doc, {
        padding: {
          top: options.padding.top,
          bottom: options.padding.bottom,
        }
      });
      cell.localPosition = new PDFCoordinate(options.boxes[i]!.x, 0);
      cell.fixedWidth = options.boxes[i]!.width;

      const column = options.columns[i]!;

      for (const line of column.content) {
        const leftIndent = (options.leftIndent ?? 0) + (line.leftIndent ?? 0);

        // Plain text line
        if (line.type === 'string') {

          const text = new PDFTextElement(this.doc, {
            text: line.strValue || '',
            color: line.render?.color || column.render?.color || this.options?.render?.color,
            background: line.render?.background || column.render?.background || this.options?.render.background,
            pts: line.render?.pts ?? column.render?.pts ?? this.options?.render.pts ?? 12,
            align: (i == 0 ? 'left' : 'right'),
            fixedWidth: (cell.fixedWidth - leftIndent)
          });

          text.localPosition = new PDFCoordinate(leftIndent, 0);
          text.recalculate();
          cell.add(text);
        }
      }

      cell.recalculate();
      cell.fixedHeight = cell.size.height;

      options.container.add(cell);
      options.container.fixedHeight = Math.max(options.container.size.height, cell.fixedHeight);
    }

  }

}