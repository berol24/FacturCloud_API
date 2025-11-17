import { Router } from "express";
import InvoiceController from "./InvoiceController.mjs";
import InvoiceArticleController from "./InvoiceArticleController.mjs";


const router = Router({ mergeParams: true });

router.use('/invoice', InvoiceController)
router.use('/invoice/:invoiceId/article', InvoiceArticleController)


export default router;