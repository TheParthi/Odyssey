from typing import List


def solve(n: int) -> List[str]:
    out = []
    for mask in range(1 << (2 * n)):
        s = format(mask, 'b').zfill(2 * n).replace('0', '(').replace('1', ')')
        bal = 0
        ok = True
        for c in s:
            bal += 1 if c == '(' else -1
            if bal < 0:
                ok = False
                break
        if ok and bal == 0:
            out.append(s)
    return out
