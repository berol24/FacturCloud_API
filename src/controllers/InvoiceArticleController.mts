import { type NextFunction, type Request, type Response, Router } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { DB } from "../services/ORM/DB.mjs";

const router = Router({ mergeParams: true });

// Read invoice articles
router.get('/',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    const limit = parseInt(request.query.limit as string) || 10;
    const offset = (parseInt(request.query.page as string) || 0) * limit;

    try {
      const data = await db.query("select * from invoice_article where invoice_id = ? limit ? offset ?", [request.params.invoiceId, limit, offset]);
      const count = await db.query<{ count: number }[] & RowDataPacket[]>("select count(*) as count from invoice_article where invoice_id = ?", [request.params.invoiceId]);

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

// Read one invoice article
router.get('/:articleId',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    try {
      const data = await db.query("select * from invoice_article where invoice_id = ? and article_id = ?", [request.params.invoiceId, request.params.articleId]);
      response.send(data[0]);
    } catch (err: unknown) {
      if (err instanceof Error) {
        next(err.message);
      } else {
        next(String(err));
      }
    }

  }
)


// Create an invoice article
router.put('/',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    try {
      const result = await db.query<ResultSetHeader>(
        'insert into invoice_article set ?',
        {
          invoice_id: request.params.invoiceId,
          ...request.body
        }
      );

      await updateInvoiceFromArticles(request.params.invoiceId);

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

// Update an invoice article
router.patch('/:articleId',
  async (request: Request, response: Response, next: NextFunction) => {

    const db = DB.Connection;

    try {
      await db.query<ResultSetHeader>(
        'update invoice_article set ? where invoice_id = ? and article_id = ?',
        [request.body, request.params.invoiceId, request.params.articleId]
      );

      await updateInvoiceFromArticles(request.params.invoiceId);

      response.send({
        id: request.params.articleId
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

    const db = DB.Connection;

    try {
      await db.query<ResultSetHeader>(
        'delete from invoice_article where invoice_id = ? and article_id = ?',
        [request.params.invoiceId, request.params.articleId]
      );

      await updateInvoiceFromArticles(request.params.invoiceId);

      response.send({
        id: request.params.articleId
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


async function updateInvoiceFromArticles(invoiceId: string|number|undefined) {
  if (!invoiceId) { return; }

  const db = DB.Connection;
  const data = await db.query("select * from invoice_article where invoice_id = ?", [invoiceId]);
  
  const articles = data[0] as RowDataPacket[];

  const total_no_vat = articles.reduce((sum, article) => sum + article.total_no_vat, 0);
  const total_vat = articles.reduce((sum, article) => sum + article.total_vat, 0);
  const total_with_vat = articles.reduce((sum, article) => sum + article.total_with_vat, 0);

  await db.query<ResultSetHeader>(
    'update invoice set ? where invoice_id = ?',
    [
      {
        total_no_vat,
        total_vat,
        total_with_vat
      }, 
      invoiceId,       
    ]
  );
}


export default router;