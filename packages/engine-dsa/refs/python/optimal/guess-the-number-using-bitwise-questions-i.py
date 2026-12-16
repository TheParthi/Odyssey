from typing import Any, List, Optional


def solve(n: int) -> int:
    def common_set_bits(num):
        v = n & num
        c = 0
        while v > 0:
            c += v & 1
            v >>= 1
        return c
    ans = 0
    for i in range(30):
        if common_set_bits(1 << i) == 1:
            ans |= 1 << i
    return ans
