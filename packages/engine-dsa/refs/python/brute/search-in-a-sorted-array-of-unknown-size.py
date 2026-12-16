from typing import List


def solve(secret: List[int], target: int) -> int:
    def get(k: int) -> int:
        if k >= len(secret):
            return 2147483647
        return secret[k]

    i = 0
    v = get(0)
    while v < target:
        i += 1
        v = get(i)
    if v == target:
        return i
    return -1
