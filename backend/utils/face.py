import io
import os
import cv2
import numpy as np
from PIL import Image
from utils.pii import KR_PATTERNS, mask_text


def remove_image_metadata(image: Image.Image) -> Image.Image:
    data = list(image.getdata())
    clean = Image.new(image.mode, image.size)
    clean.putdata(data)
    return clean

def _load_face_cascade():
    try:
        # cv2 data 폴더 직접 찾기
        import cv2
        cv2_path = cv2.__file__  # cv2 dll 경로
        data_dir = os.path.join(os.path.dirname(cv2_path), "data")
        cascade_path = os.path.join(data_dir, "haarcascade_frontalface_default.xml")
        print(f"시도 경로: {cascade_path}")
        
        # ASCII 경로로 인코딩해서 읽기
        with open(cascade_path, 'r', encoding='utf-8') as f:
            xml_content = f.read()
        
        # 영문 temp 경로
        tmp_path = "C:\\Users\\Public\\cascade.xml"
        with open(tmp_path, 'w', encoding='utf-8') as f:
            f.write(xml_content)
        
        cascade = cv2.CascadeClassifier(tmp_path)
        if cascade.empty():
            print("로드 실패")
            return None
        print("cascade 로드 성공")
        return cascade
    except Exception as e:
        print(f"cascade 로드 예외: {e}")
        return None

def detect_and_blur_faces(image_bytes: bytes, blur_target: str = "face") -> dict:
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    face_cascade = _load_face_cascade()
    if face_cascade is None or face_cascade.empty():
        print("cascade 로드 실패")
        return {"image": image_bytes, "face_count": 0}

    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
    print(f"감지된 얼굴 수: {len(faces)}")

    if len(faces) == 0:
        return {"image": image_bytes, "face_count": 0}

    result = img.copy()

    if blur_target == "face":
        for (x, y, w, h) in faces:
            roi = result[y:y+h, x:x+w]
            blurred = cv2.GaussianBlur(roi, (99, 99), 30)
            result[y:y+h, x:x+w] = blurred

    elif blur_target == "background":
        mask = np.zeros(img.shape[:2], dtype=np.uint8)
        for (x, y, w, h) in faces:
            mask[y:y+h, x:x+w] = 255
        blurred_all = cv2.GaussianBlur(img, (99, 99), 30)
        result = np.where(mask[:, :, np.newaxis] == 255, img, blurred_all)

    _, buffer = cv2.imencode(".png", result)
    return {"image": buffer.tobytes(), "face_count": int(len(faces))}


def blackbox_regions_with_pii(image_bytes: bytes) -> dict:
    import pytesseract
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    pil_img = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))

    data = pytesseract.image_to_data(pil_img, lang="kor+eng", output_type=pytesseract.Output.DICT)
    full_text = " ".join([t for t in data["text"] if t.strip()])

    result_text = mask_text(full_text)
    findings = result_text["findings"]

    pii_words = set(f["original"] for f in findings)

    result_img = img.copy()
    for i in range(len(data["text"])):
        word = data["text"][i]
        if word.strip() in pii_words:
            x, y, w, h = data["left"][i], data["top"][i], data["width"][i], data["height"][i]
            cv2.rectangle(result_img, (x, y), (x+w, y+h), (0, 0, 0), -1)

    _, buffer = cv2.imencode(".png", result_img)
    return {"image": buffer.tobytes(), "findings": findings}


def process_image(
    image_bytes: bytes,
    blur_mode: str = "none",
    pii_mode: str = "blackbox",
    remove_metadata: bool = True,
) -> dict:
    pil_img = Image.open(io.BytesIO(image_bytes))
    if remove_metadata:
        pil_img = remove_image_metadata(pil_img)
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    current_bytes = buf.getvalue()

    findings = []
    face_count = 0

    if blur_mode in ("face", "background"):
        face_result = detect_and_blur_faces(current_bytes, blur_target=blur_mode)
        current_bytes = face_result["image"]
        face_count = face_result["face_count"]

    if pii_mode == "blackbox":
        pii_result = blackbox_regions_with_pii(current_bytes)
        current_bytes = pii_result["image"]
        findings = pii_result["findings"]

    return {
        "image": current_bytes,
        "face_count": face_count,
        "pii_findings": findings,
        "metadata_removed": remove_metadata,
    }