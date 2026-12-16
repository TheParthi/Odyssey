from typing import Any, List, Optional

def solve(low: str, high: str) -> int:
    flip = {'0': '0', '1': '1', '6': '9', '8': '8', '9': '6'}
    count = 0
    for x in range(int(low), int(high) + 1):
        s = str(x)
        ok = True
        j = 0
        while j < len(s) - j:
            if flip.get(s[j]) != s[len(s) - 1 - j]:
                ok = False
                break
            j += 1
        if ok:
            count += 1
    return count
