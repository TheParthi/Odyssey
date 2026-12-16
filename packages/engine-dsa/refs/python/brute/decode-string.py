from typing import Any, List, Optional

def solve(s: str) -> str:
    e = s
    while "]" in e:
        close = e.index("]")
        open_ = e.rfind("[", 0, close)
        d = open_
        while d > 0 and "0" <= e[d - 1] <= "9":
            d -= 1
        k = int(e[d:open_])
        inner = e[open_ + 1:close]
        e = e[:d] + inner * k + e[close + 1:]
    return e
