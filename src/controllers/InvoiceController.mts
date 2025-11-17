import { type NextFunction, type Request, type Response, Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { DB } from "../services/ORM/DB.mjs";
import { PDFInvoice } from "../services/PDF/PDFInvoice.mjs";
import type { IPDFInvoiceDocument } from "../services/PDF/interfaces/IPDFInvoice.mjs";

const router = Router({ mergeParams: true });

// Read invoices
router.get('/',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    const limit = parseInt(request.query.limit as string) || 10;
    const offset = (parseInt(request.query.page as string) || 0) * limit;

    try {
      const data = await db.query("select * from invoice limit ? offset ?", [limit, offset]);
      const count = await db.query<{ count: number }[] & RowDataPacket[]>("select count(*) as count from invoice");

      response.send({
        total: count[0][0]!.count,
        rows: data[0]
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)

// Read one invoice
router.get('/:invoiceId',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    try {
      const data = await db.query("select * from invoice where invoice_id = ?", [request.params.invoiceId]);      
      response.send(data[0]);
    }catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)


// Create an invoice
router.put('/',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    try {
      const result = await db.query<ResultSetHeader>(
        'insert into invoice set ?',
        request.body
      );

      response.send({
        id: result[0].insertId
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)

// Update an invoice
router.patch('/:invoiceId',
  async (request: Request, response: Response, next: NextFunction) => {

    //const db = DB.Connection;

    try {
      // const result = await db.query<ResultSetHeader>(
      //   'update invoice set ? where invoice_id = ?',
      //   [request.body, request.params.invoiceId]
      // );

      response.send({
        id: request.params.invoiceId
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)

// Delete an invoice
router.delete('/:id',
  async (request: Request, response: Response, next: NextFunction) => {

    // const db = DB.Connection;

    try {
      // const result = await db.query<ResultSetHeader>(
      //   'delete from invoice where invoice_id = ?',
      //   request.params.id
      // );

      response.send({
        id: request.params.id
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)

// Render an invoice
router.get('/:invoiceId/pdf',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;    

    const euroString = (amount: number|undefined): string => {
      return (amount || 0).toFixed(2) + ' €';
    }

    try {
      // Load the invoice
      const [invoiceRaw] = await db.query<RowDataPacket[]>("select * from invoice where invoice_id = ?", [request.params.invoiceId]);  
      // const invoice = (invoiceRaw[0] as any)[0];
      const invoice = invoiceRaw[0];
      
      if (!invoice) {
        response.status(404).send({ error: "Invoice not found" });
        return;
      }
      // Load the articles
      const data = await db.query("select * from invoice_article where invoice_id = ?", [request.params.invoiceId]);  
      const articles = data[0] as RowDataPacket[];

      const invoiceDoc: IPDFInvoiceDocument = {
        title: 'Facture',
        from: {
          name: 'Acme Corp',
          lines: [
            '123 Rue de la Paix',
            '75000 Paris',
            'France'
          ],
          contact: {
            title: 'Services Comptabilité',
            lines: [
              'M. John Does'
            ],
            email: 'john.doe@acme.com',
          }
        },
        subject: 'Facture pour services rendus',
        number: {
          title: 'Numéro de facture',
          value: invoice.reference
        },
        date: {
          title: 'Date de facture',
          value: '2024-01-15'
        },
        dueDate: {
          title: 'Date d\'échéance',
          value: '2024-02-15'
        },
        to: {
          name: 'Client SARL',
          lines: [
            '456 Avenue des Clients',
            '69000 Lyon',
            'France'
          ]
        },
        tableHeadings: {
          name: 'Article',
          quantity: 'Qté',
          price: 'Prix Unitaire',
          vat: 'TVA',
          vatAmount: 'Montant TVA',
          total: 'Total'
        },
        articles: articles.map(article => ({
          name: article.name,
          quantity: article.quantity.toString(),
          price: euroString(article.unit_price),
          vat: (article.vat_rate.toString() * 100).toFixed(2) + '%',
          vatAmount: euroString(article.total_vat),
          total: euroString(article.total_with_vat)
        })),
        totals: {
          totalHt: {
            title: 'Total HT',
            value: euroString(invoice.total_no_vat)
          },
          totalVat: {
            title: 'Total TVA',
            value: euroString(invoice.total_vat)
          },
          total: {
            title: 'Total TTC',
            value: euroString(invoice.total_with_vat)
          }
        }
      }
      
      const renderer = new PDFInvoice(invoiceDoc);
      await renderer.render();

      const pdfData = await renderer.toArray()
      const nodeBuffer = Buffer.from(pdfData);

      response.setHeader('Content-Type', 'application/pdf');
      response.send(nodeBuffer);

    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)



export default router;