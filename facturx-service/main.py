from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import base64
from io import BytesIO
import logging
import os
import tempfile

# Configuration du logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

try:
    from facturx import generate_facturx_from_file
    FACTURX_AVAILABLE = True
except ImportError:
    try:
        # Essayer une autre importation possible
        from facturx import generate_from_file as generate_facturx_from_file
        FACTURX_AVAILABLE = True
    except ImportError:
        logger.warning("La librairie factur-x n'est pas disponible. Installation: pip install factur-x")
        FACTURX_AVAILABLE = False
        generate_facturx_from_file = None

app = FastAPI(title="FacturX Service")


class GenerateRequest(BaseModel):
    pdfBase64: str
    xml: str
    filename: str | None = None


class GenerateResponse(BaseModel):
    pdfBase64: str


@app.post("/generate", response_model=GenerateResponse)
async def generate_facturx(req: GenerateRequest) -> GenerateResponse:
    if not FACTURX_AVAILABLE or generate_facturx_from_file is None:
        raise HTTPException(
            status_code=500,
            detail="La librairie factur-x n'est pas disponible. Veuillez l'installer: pip install factur-x"
        )
    
    try:
        # Décoder le PDF base64
        pdf_bytes = base64.b64decode(req.pdfBase64)
        input_pdf = BytesIO(pdf_bytes)
        
        # Encoder le XML en UTF-8
        xml_bytes = req.xml.encode("utf-8")
        
        logger.info(f"Génération Factur-X: PDF size={len(pdf_bytes)} bytes, XML size={len(xml_bytes)} bytes")
        
        # Générer le PDF Factur-X conforme PDF/A-3.
        # Note: dans la version installée, generate_from_file retourne un bool et écrit sur disque.
        input_tmp_path: str | None = None
        output_tmp_path: str | None = None

        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as input_tmp:
                input_tmp_path = input_tmp.name
                input_tmp.write(pdf_bytes)

            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as output_tmp:
                output_tmp_path = output_tmp.name

            # Générer le PDF Factur-X avec le XML intégré en pièce jointe
            ok = generate_facturx_from_file(
                input_tmp_path,
                xml_bytes,
                facturx_level="basic",  # BASIC, COMFORT, EXTENDED
                output_pdf_file=output_tmp_path,
            )
            logger.info(f"factur-x a retourné: {ok!r}")

            # Vérifier que le fichier de sortie existe
            if not os.path.exists(output_tmp_path):
                raise RuntimeError(f"Le fichier de sortie n'a pas été créé: {output_tmp_path}")

            with open(output_tmp_path, "rb") as f:
                facturx_pdf_bytes = f.read()
            
            logger.info(f"PDF Factur-X généré: {len(facturx_pdf_bytes)} bytes (XML intégré en pièce jointe)")
        finally:
            for path in (input_tmp_path, output_tmp_path):
                if path and os.path.exists(path):
                    try:
                        os.remove(path)
                    except Exception:
                        pass

        if len(facturx_pdf_bytes) < 1000:
            raise RuntimeError(
                f"PDF Factur-X généré anormalement petit ({len(facturx_pdf_bytes)} bytes)."
            )
        
        output_b64 = base64.b64encode(facturx_pdf_bytes).decode("ascii")
        logger.info(f"✅ PDF Factur-X généré avec succès: {len(facturx_pdf_bytes)} bytes")
        logger.info(f"📎 Le XML Factur-X est maintenant intégré dans le PDF en pièce jointe")
        
        return GenerateResponse(pdfBase64=output_b64)
    except Exception as e:
        logger.error(f"Erreur lors de la génération Factur-X: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"FacturX error: {str(e)}")


@app.get("/health")
async def health():
    """Endpoint de santé pour vérifier que le service est disponible."""
    return {
        "status": "ok",
        "facturx_available": FACTURX_AVAILABLE,
        "service": "Factur-X Integration Service",
        "version": "1.0.0"
    }


@app.get("/")
async def root():
    """Endpoint racine avec informations sur le service."""
    return {
        "service": "Factur-X Integration Service",
        "version": "1.0.0",
        "description": "Service pour intégrer le XML Factur-X dans un PDF (PDF/A-3 avec XML en pièce jointe)",
        "endpoints": {
            "health": "GET /health - Vérifier que le service est disponible",
            "generate": "POST /generate - Générer un PDF Factur-X"
        },
        "facturx_available": FACTURX_AVAILABLE
    }
