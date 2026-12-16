from typing import Any, List, Optional


def solve(dividend: int, divisor: int) -> int:
    if dividend == -2147483648 and divisor == -1:
        return 2147483647
    negative = (dividend < 0) != (divisor < 0)
    n, d = abs(dividend), abs(divisor)
    q = 0
    while n >= d:
        chunk, count = d, 1
        while chunk + chunk <= n:
            chunk += chunk
            count += count
        n -= chunk
        q += count
    return -q if negative else q
