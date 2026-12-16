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
    for c in range(64):
        hits = judge.common_bits(c)
        judge.common_bits(c)
        if hits == 6:
            return c
    return -1
