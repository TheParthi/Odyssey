def solve(dividend: int, divisor: int) -> int:
    if dividend == -2147483648 and divisor == -1:
        return 2147483647
    negative = (dividend < 0) != (divisor < 0)
    n, d, q = abs(dividend), abs(divisor), 0
    while n >= d:
        n -= d
        q += 1
    return -q if negative else q
