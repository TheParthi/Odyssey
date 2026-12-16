import sys
from typing import List


def solve(bills: List[int]) -> bool:
    sys.setrecursionlimit(max(1000, 2 * len(bills) + 100))

    def serve(i, fives, tens):
        if i == len(bills):
            return True
        b = bills[i]
        if b == 5:
            return serve(i + 1, fives + 1, tens)
        if b == 10:
            return fives > 0 and serve(i + 1, fives - 1, tens + 1)
        if tens > 0 and fives > 0 and serve(i + 1, fives - 1, tens - 1):
            return True
        return fives >= 3 and serve(i + 1, fives - 3, tens)

    return serve(0, 0, 0)
