from typing import Any, List, Optional

def solve(num: str, target: int) -> List[str]:
    out: List[str] = []

    def go(i: int, expr: str, value: int, last: int) -> None:
        if i == len(num):
            if value == target:
                out.append(expr)
            return
        for j in range(i, len(num)):
            if j > i and num[i] == '0':
                break
            part = num[i:j + 1]
            x = int(part)
            if i == 0:
                go(j + 1, part, x, x)
            else:
                go(j + 1, expr + '+' + part, value + x, x)
                go(j + 1, expr + '-' + part, value - x, -x)
                go(j + 1, expr + '*' + part, value - last + last * x, last * x)

    go(0, '', 0, 0)
    out.sort()
    return out
