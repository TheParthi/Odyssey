from typing import List


def solve(low: int, high: int) -> List[int]:
    result = []
    for v in range(low, high + 1):
        x = v // 10
        last = v % 10
        ok = True
        while x > 0 and ok:
            ok = abs(x % 10 - last) == 1
            last = x % 10
            x //= 10
        if ok:
            result.append(v)
    return result
