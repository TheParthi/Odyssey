from typing import Any, List, Optional

def solve(s: str) -> str:
    kept = []
    for ch in s:
        if ch != ' ':
            kept.append(ch)
    return ''.join(kept)
