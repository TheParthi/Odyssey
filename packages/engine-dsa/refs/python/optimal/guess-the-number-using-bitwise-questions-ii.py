from typing import Any, List, Optional


class Judge:
    def __init__(self, secret):
        self.n = secret

    def common_bits(self, num):
        same = 6 - bin(self.n ^ num).count('1')
        self.n ^= num
        return same


def solve(secret: int) -> int:
    judge = Judge(secret)
    ans = 0
    for i in range(6):
        a = judge.common_bits(1 << i)
        b = judge.common_bits(1 << i)
        if a > b:
            ans |= 1 << i
    return ans
