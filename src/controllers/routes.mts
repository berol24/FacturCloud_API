import { Router } from "express";
import InvoiceController from "./InvoiceController.mjs";
import InvoiceArticleController from "./InvoiceArticleController.mjs";


const router = Router({ mergeParams: true });

router.use('/invoice', InvoiceController)
router.use('/invoice/:invoiceId/article', InvoiceArticleController)
router.get('/info', (req, res) => {
  res.json({
    app: "Invoicing API",
    version: "1.0.0",
    description: "API for managing invoices and their articles."
  });
});

export default router;