from typing import List


def solve(nums: List[int]) -> int:
    total = 0
    for code in nums:
        depth = code // 100
        pos = code // 10 % 10
        has_child = any(c // 100 == depth + 1 and (c // 10 % 10 + 1) // 2 == pos for c in nums)
        if has_child:
            continue
        d, p, s = depth, pos, 0
        while d >= 1:
            found = next(c for c in nums if c // 100 == d and c // 10 % 10 == p)
            s += found % 10
            d -= 1
            p = (p + 1) // 2
        total += s
    return total
