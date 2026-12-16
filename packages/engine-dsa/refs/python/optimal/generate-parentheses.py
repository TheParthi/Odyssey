from typing import Any, List, Optional

def solve(n: int) -> List[str]:
    out: List[str] = []

    def go(s: str, open_: int, close: int) -> None:
        if len(s) == 2 * n:
            out.append(s)
            return
        if open_ < n:
            go(s + '(', open_ + 1, close)
        if close < open_:
            go(s + ')', open_, close + 1)

    go('', 0, 0)
    return out
