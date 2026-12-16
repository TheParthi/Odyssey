from typing import Any, List, Optional


def solve(n: int) -> int:
    def common_set_bits(num):
        v = n & num
        c = 0
        while v > 0:
            c += v & 1
            v >>= 1
        return c

    total = common_set_bits(1073741823)
    for x in range(1, 1073741824):
        ones = 0
        y = x
        while y > 0:
            ones += y & 1
            y >>= 1
        got = common_set_bits(x)
        if ones == total and got == total:
            return x
    return -1
