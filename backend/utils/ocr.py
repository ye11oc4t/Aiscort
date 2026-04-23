import io
import fitz  # pymupdf
import pytesseract
from PIL import Image
from docx import Document
import openpyxl
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r"C:/Program Files/Tesseract-OCR/tesseract.exe"


def ocr_image_bytes(image_bytes: bytes) -> str:
    """이미지 바이트에서 텍스트 추출"""
    image = Image.open(io.BytesIO(image_bytes))
    # 한국어 + 영어
    text = pytesseract.image_to_string(image, lang="kor+eng")
    return text.strip()


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """PDF에서 텍스트 추출 (텍스트 레이어 우선, 없으면 OCR)"""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    texts = []
    for page in doc:
        text = page.get_text()
        if text.strip():
            texts.append(text)
        else:
            # 스캔 PDF → 이미지로 변환 후 OCR
            pix = page.get_pixmap(dpi=200)
            img_bytes = pix.tobytes("png")
            texts.append(ocr_image_bytes(img_bytes))
    return "\n".join(texts)


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Word 문서에서 텍스트 추출"""
    doc = Document(io.BytesIO(file_bytes))
    return "\n".join([para.text for para in doc.paragraphs if para.text.strip()])


def extract_text_from_xlsx(file_bytes: bytes) -> str:
    """Excel 파일에서 텍스트 추출"""
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    texts = []
    for sheet in wb.worksheets:
        for row in sheet.iter_rows(values_only=True):
            row_text = " | ".join([str(cell) for cell in row if cell is not None])
            if row_text.strip():
                texts.append(row_text)
    return "\n".join(texts)


SUPPORTED_FILE_TYPES = {
    "application/pdf": extract_text_from_pdf,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": extract_text_from_docx,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": extract_text_from_xlsx,
}

EXTENSION_MAP = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


def extract_text_from_file(file_bytes: bytes, content_type: str) -> str:
    extractor = SUPPORTED_FILE_TYPES.get(content_type)
    if not extractor:
        raise ValueError(f"지원하지 않는 파일 형식: {content_type}")
    return extractor(file_bytes)