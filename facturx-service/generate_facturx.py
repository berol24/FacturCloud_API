#!/usr/bin/env python3
"""
Script standalone pour générer un PDF Factur-X à partir d'un PDF et d'un XML.
Usage:
    python generate_facturx.py input.pdf factur-x.xml output.pdf
    python generate_facturx.py input.pdf factur-x.xml  # Crée input_facturx.pdf
"""

import sys
import os
import logging
from pathlib import Path

# Configuration du logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

try:
    from facturx import generate_facturx_from_file
    FACTURX_AVAILABLE = True
    logger.info("✅ Bibliothèque factur-x chargée avec succès")
except ImportError:
    try:
        from facturx import generate_from_file as generate_facturx_from_file
        FACTURX_AVAILABLE = True
        logger.info("✅ Bibliothèque factur-x chargée avec succès (méthode alternative)")
    except ImportError:
        logger.error("❌ La librairie factur-x n'est pas disponible.")
        logger.error("   Installation: pip install factur-x")
        sys.exit(1)


def generate_facturx_pdf(pdf_path: str, xml_path: str, output_path: str = None) -> str:
    """
    Génère un PDF Factur-X conforme à partir d'un PDF et d'un XML.
    
    Args:
        pdf_path: Chemin vers le fichier PDF d'entrée
        xml_path: Chemin vers le fichier XML Factur-X
        output_path: Chemin vers le fichier PDF de sortie (optionnel)
    
    Returns:
        Chemin vers le fichier PDF généré
    """
    if not FACTURX_AVAILABLE:
        raise RuntimeError("La bibliothèque factur-x n'est pas disponible")
    
    # Vérifier que les fichiers d'entrée existent
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"Fichier PDF introuvable: {pdf_path}")
    
    if not os.path.exists(xml_path):
        raise FileNotFoundError(f"Fichier XML introuvable: {xml_path}")
    
    # Déterminer le chemin de sortie
    if output_path is None:
        pdf_base = Path(pdf_path).stem
        pdf_dir = Path(pdf_path).parent
        output_path = str(pdf_dir / f"{pdf_base}_facturx.pdf")
    
    logger.info(f"📄 PDF d'entrée: {pdf_path} ({os.path.getsize(pdf_path)} bytes)")
    logger.info(f"📄 XML d'entrée: {xml_path} ({os.path.getsize(xml_path)} bytes)")
    logger.info(f"📄 PDF de sortie: {output_path}")
    
    # Lire le XML
    with open(xml_path, 'rb') as f:
        xml_bytes = f.read()
    
    logger.info(f"📦 Taille du XML: {len(xml_bytes)} bytes")
    
    # Générer le PDF Factur-X
    try:
        logger.info("🔄 Génération du PDF Factur-X...")
        ok = generate_facturx_from_file(
            pdf_path,
            xml_bytes,
            facturx_level="basic",  # BASIC, COMFORT, EXTENDED
            output_pdf_file=output_path,
        )
        
        if not ok:
            logger.warning("⚠️ generate_facturx_from_file a retourné False")
        
        # Vérifier que le fichier de sortie existe et n'est pas vide
        if not os.path.exists(output_path):
            raise RuntimeError(f"Le fichier de sortie n'a pas été créé: {output_path}")
        
        output_size = os.path.getsize(output_path)
        if output_size < 1000:
            raise RuntimeError(
                f"PDF Factur-X généré anormalement petit ({output_size} bytes). "
                "Vérifiez que le PDF et le XML sont valides."
            )
        
        logger.info(f"✅ PDF Factur-X généré avec succès: {output_path} ({output_size} bytes)")
        logger.info(f"📎 Le XML Factur-X est maintenant intégré dans le PDF en pièce jointe")
        
        return output_path
        
    except Exception as e:
        logger.error(f"❌ Erreur lors de la génération Factur-X: {str(e)}", exc_info=True)
        raise


def main():
    """Point d'entrée principal du script."""
    if len(sys.argv) < 3:
        print("Usage:")
        print(f"  {sys.argv[0]} <pdf_input> <xml_input> [pdf_output]")
        print("\nExemples:")
        print(f"  {sys.argv[0]} facture.pdf factur-x.xml facture_facturx.pdf")
        print(f"  {sys.argv[0]} facture.pdf factur-x.xml  # Crée facture_facturx.pdf")
        sys.exit(1)
    
    pdf_input = sys.argv[1]
    xml_input = sys.argv[2]
    pdf_output = sys.argv[3] if len(sys.argv) > 3 else None
    
    try:
        output_path = generate_facturx_pdf(pdf_input, xml_input, pdf_output)
        print(f"\n✅ Succès! PDF Factur-X généré: {output_path}")
        print("📎 Le XML est maintenant intégré dans le PDF en pièce jointe.")
        sys.exit(0)
    except Exception as e:
        logger.error(f"❌ Erreur: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
