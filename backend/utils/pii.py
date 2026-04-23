import re

# 가명처리 기법
TECHNIQUES = ["masking", "delete", "generalize", "replace", "skip"]

KR_PATTERNS = {
    "KR_PHONE": [
        r"010[-\s]?\d{4}[-\s]?\d{4}",
        r"01[1-9][-\s]?\d{3,4}[-\s]?\d{4}",
        r"\+82[-\s]?10[-\s]?\d{4}[-\s]?\d{4}",
        r"\+8210\d{8}",
    ],
    "KR_RRN": [
        r"\d{6}[-\s]?[1-4]\d{6}",
    ],
    "KR_NAME": [
        r"(?<![가-힣])[가-힣]{2,4}(?=\s*(씨|님|씨는|님은))",
    ],
    "KR_ADDRESS": [
        r"[가-힣]+(?:시|도)\s+[가-힣]+(?:구|군|시)\s+[가-힣]+(?:동|읍|면|로|길)\s*\d+",
    ],
    "KR_EMAIL": [
        r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
    ],
    "KR_CARD": [
        r"\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}",
    ],
    "KR_ACCOUNT": [
        r"\d{3,6}-\d{2,6}-\d{2,6}",
    ],
    "KR_PASSPORT": [
        r"[A-Z]{1,2}\d{7,9}",
    ],
    "KR_DRIVER": [
        r"\d{2}-\d{2}-\d{6}-\d{2}",
    ],
    "KR_BUSINESS": [
        r"\d{3}-\d{2}-\d{5}",
    ],
    "KR_FOREIGNER": [
        r"\d{6}[-\s]?[5-8]\d{6}",
    ],
    "KR_IP": [
        r"\b(?:\d{1,3}\.){3}\d{1,3}\b",
    ],
    "KR_DATE": [
        r"\d{4}[-./]\d{1,2}[-./]\d{1,2}",
        r"\d{4}년\s*\d{1,2}월\s*\d{1,2}일",
    ],
    "KR_AGE": [
        r"\d{1,3}\s*세",
        r"\d{1,3}\s*살",
    ],
}

ENTITY_LABELS = {
    "KR_PHONE":    "전화번호",
    "KR_RRN":      "주민등록번호",
    "KR_NAME":     "이름",
    "KR_ADDRESS":  "주소",
    "KR_EMAIL":    "이메일",
    "KR_CARD":     "카드번호",
    "KR_ACCOUNT":  "계좌번호",
    "KR_PASSPORT": "여권번호",
    "KR_DRIVER":   "운전면허번호",
    "KR_BUSINESS": "사업자등록번호",
    "KR_FOREIGNER":"외국인등록번호",
    "KR_IP":       "IP주소",
    "KR_DATE":     "날짜",
    "KR_AGE":      "나이",
}

MASK_CHAR = "*"

# 기본 기법 (엔티티별)
DEFAULT_TECHNIQUES = {
    "KR_PHONE":     "masking",
    "KR_RRN":       "masking",
    "KR_NAME":      "replace",
    "KR_ADDRESS":   "generalize",
    "KR_EMAIL":     "masking",
    "KR_CARD":      "masking",
    "KR_ACCOUNT":   "masking",
    "KR_PASSPORT":  "masking",
    "KR_DRIVER":    "masking",
    "KR_BUSINESS":  "masking",
    "KR_FOREIGNER": "masking",
    "KR_IP":        "generalize",
    "KR_DATE":      "generalize",
    "KR_AGE":       "generalize",
}


def apply_technique(entity_type: str, value: str, technique: str) -> str | None:
    """
    가명처리 기법 적용
    반환값이 None이면 해당 위치 텍스트 삭제
    """
    if technique == "skip":
        return value

    if technique == "delete":
        return None

    if technique == "replace":
        label = ENTITY_LABELS.get(entity_type, entity_type)
        return f"[{label}]"

    if technique == "masking":
        return _mask_value(entity_type, value)

    if technique == "generalize":
        return _generalize_value(entity_type, value)

    return MASK_CHAR * len(value)


def _mask_value(entity_type: str, value: str) -> str:
    if entity_type == "KR_PHONE":
        return re.sub(r"(\d{3,4})([-\s]?\d{4})([-\s]?\d{4})",
                      lambda m: m.group(1) + re.sub(r"\d", "*", m.group(2)) + m.group(3), value)
    elif entity_type in ("KR_RRN", "KR_FOREIGNER"):
        return re.sub(r"([1-8]\d{6})$", "*******", value)
    elif entity_type == "KR_EMAIL":
        local, domain = value.split("@", 1)
        return local[0] + MASK_CHAR * (len(local) - 1) + "@" + domain
    elif entity_type == "KR_CARD":
        parts = re.split(r"[-\s]", value)
        if len(parts) == 4:
            return f"{parts[0]}-****-****-{parts[3]}"
        return MASK_CHAR * len(value)
    elif entity_type == "KR_ACCOUNT":
        parts = value.split("-")
        if len(parts) >= 2:
            return parts[0] + "-" + MASK_CHAR * len(parts[1]) + ("-" + "-".join(parts[2:]) if len(parts) > 2 else "")
        return MASK_CHAR * len(value)
    elif entity_type == "KR_DRIVER":
        return re.sub(r"\d{6}", "******", value)
    elif entity_type == "KR_IP":
        parts = value.split(".")
        return ".".join(parts[:2]) + ".*.*"
    else:
        return MASK_CHAR * len(value)


def _generalize_value(entity_type: str, value: str) -> str:
    if entity_type == "KR_DATE":
        year = re.search(r"\d{4}", value)
        if year:
            y = int(year.group())
            decade = (y // 10) * 10
            return f"{decade}년대"
        return "[날짜]"
    elif entity_type == "KR_AGE":
        age = re.search(r"\d+", value)
        if age:
            a = int(age.group())
            decade = (a // 10) * 10
            return f"{decade}대"
        return "[나이]"
    elif entity_type == "KR_ADDRESS":
        m = re.search(r"[가-힣]+(?:시|도)", value)
        return m.group() + " 일대" if m else "[주소]"
    elif entity_type == "KR_IP":
        parts = value.split(".")
        return ".".join(parts[:2]) + ".0.0/16"
    else:
        return _mask_value(entity_type, value)


def mask_text(text: str, techniques: dict = None) -> dict:
    """
    텍스트에서 PII 탐지 및 가명처리
    techniques: {"KR_PHONE": "masking", "KR_EMAIL": "delete", ...}
    """
    if techniques is None:
        techniques = DEFAULT_TECHNIQUES

    findings = []
    positions = []

    for entity_type, patterns in KR_PATTERNS.items():
        technique = techniques.get(entity_type, DEFAULT_TECHNIQUES.get(entity_type, "masking"))
        if technique == "skip":
            continue
        for pattern in patterns:
            for match in re.finditer(pattern, text):
                start, end = match.start(), match.end()
                original = match.group()
                processed = apply_technique(entity_type, original, technique)
                findings.append({
                    "entity_type": entity_type,
                    "label": ENTITY_LABELS.get(entity_type, entity_type),
                    "original": original,
                    "masked": processed if processed is not None else "",
                    "technique": technique,
                    "start": start,
                    "end": end,
                })
                positions.append((start, end, processed))

    # 역순 치환
    positions_sorted = sorted(positions, key=lambda x: x[0], reverse=True)
    result = list(text)
    for start, end, processed in positions_sorted:
        if processed is None:
            result[start:end] = []
        else:
            result[start:end] = list(processed)
    masked_text = "".join(result)

    return {
        "original": text,
        "masked": masked_text,
        "findings": findings,
        "count": len(findings),
    }