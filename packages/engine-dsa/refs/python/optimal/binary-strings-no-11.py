from typing import Any, List, Optional

def solve(n: int) -> List[str]:
    out: List[str] = []

    def build(s: str) -> None:
        if len(s) == n:
            out.append(s)
            return
        build(s + '0')
        if not s or s[-1] == '0':
            build(s + '1')

    build('')
    return out
