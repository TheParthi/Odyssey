from typing import List

BITS = 6


def solve(nums: List[int]) -> int:
    root = [None, None]
    for x in nums:
        node = root
        for b in range(BITS - 1, -1, -1):
            bit = (x >> b) & 1
            if node[bit] is None:
                node[bit] = [None, None]
            node = node[bit]
    best = 0
    for x in nums:
        node = root
        xor = 0
        for b in range(BITS - 1, -1, -1):
            want = 1 - ((x >> b) & 1)
            if node[want] is not None:
                xor |= 1 << b
                node = node[want]
            else:
                node = node[1 - want]
        best = max(best, xor)
    return best
