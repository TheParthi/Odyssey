from typing import List


def solve(s: str) -> List[str]:
    res: List[str] = []
    for i in range(len(s) - 1):
        cand = ""
        diff = 0
        for j, original in enumerate(s):
            ch = "-" if j == i or j == i + 1 else original
            if ch != original:
                diff += 1
            cand += ch
        if diff == 2:
            res.append(cand)
    return res
