from typing import Any, List, Optional

def solve(s: str) -> bool:
    clean = ""
    for ch in s:
        c = ch.lower()
        if ("a" <= c <= "z") or ("0" <= c <= "9"):
            clean += c
    back = ""
    for j in range(len(clean) - 1, -1, -1):
        back += clean[j]
    return clean == back
