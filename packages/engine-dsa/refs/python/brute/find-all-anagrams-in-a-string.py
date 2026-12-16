from typing import Any, List, Optional

def solve(s: str, p: str) -> List[int]:
    target = "".join(sorted(p))
    res = []
    for i in range(len(s) - len(p) + 1):
        win = "".join(sorted(s[i:i + len(p)]))
        if win == target:
            res.append(i)
    return res
