from typing import List


def solve(n: int) -> List[str]:
    pairs = [('0', '0'), ('1', '1'), ('6', '9'), ('8', '8'), ('9', '6')]

    def grow(k):
        if k == 0:
            return ['']
        if k == 1:
            return ['0', '1', '8']
        inner = grow(k - 2)
        out = []
        for a, b in pairs:
            if a == '0' and k == n:
                continue
            for mid in inner:
                out.append(a + mid + b)
        return out

    return grow(n)
