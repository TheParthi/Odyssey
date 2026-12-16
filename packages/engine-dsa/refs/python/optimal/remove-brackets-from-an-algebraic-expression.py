from typing import Any, List, Optional

def solve(expr: str) -> str:
    signs = [1]
    sign = 1
    out = []
    for ch in expr:
        if ch == '+':
            sign = 1
        elif ch == '-':
            sign = -1
        elif ch == '(':
            signs.append(signs[-1] * sign)
            sign = 1
        elif ch == ')':
            signs.pop()
        else:
            eff = signs[-1] * sign
            if out:
                out.append('+' if eff == 1 else '-')
            out.append(ch)
    return "".join(out)
