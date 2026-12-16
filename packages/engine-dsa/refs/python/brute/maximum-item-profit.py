from typing import List


def solve(n: int, c0: int, d0: int, specials: List[List[int]]) -> int:
    def best(t, left):
        if t == len(specials):
            return (left // c0) * d0
        a, b, c, d = specials[t]
        res = 0
        k = 0
        while k * b <= a and k * c <= left:
            res = max(res, k * d + best(t + 1, left - k * c))
            k += 1
        return res

    return best(0, n)
