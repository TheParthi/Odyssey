from typing import Any, List, Optional

def solve(str: str) -> str:
    kept = []
    for ch in str:
        c = ord(ch)
        if 65 <= c <= 90 or 97 <= c <= 122:
            kept.append(ch)
    return "".join(kept)
