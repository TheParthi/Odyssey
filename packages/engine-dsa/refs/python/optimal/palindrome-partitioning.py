from typing import Any, List, Optional

def solve(s: str) -> List[List[str]]:
    out: List[List[str]] = []
    parts: List[str] = []

    def go(start: int) -> None:
        if start == len(s):
            out.append(parts[:])
            return
        for end in range(start + 1, len(s) + 1):
            piece = s[start:end]
            if piece != piece[::-1]:
                continue
            parts.append(piece)
            go(end)
            parts.pop()

    go(0)
    return out
