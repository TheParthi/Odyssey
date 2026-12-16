from typing import Any, List, Optional


def solve(s: str, num1: int, num2: int) -> int:
    count = 0
    n = len(s)
    for i in range(n):
        zeros = 0
        ones = 0
        for j in range(i, n):
            if s[j] == '0':
                zeros += 1
            else:
                ones += 1
            if zeros * num2 == ones * num1:
                count += 1
    return count
