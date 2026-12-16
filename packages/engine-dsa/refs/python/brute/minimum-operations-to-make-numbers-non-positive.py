from typing import List


def solve(nums: List[int], x: int, y: int) -> int:
    t = 0
    while True:
        t += 1
        need = 0
        for v in nums:
            drop = t * y
            if v > drop:
                need += -(-(v - drop) // (x - y))
        if need <= t:
            return t
