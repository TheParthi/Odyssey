def solve(l: int, r: int, k: int) -> int:
    M = 1000000007
    m = r - l + 1
    digit_sum = (l + r) * m // 2
    ways = pow(m, k - 1, M)
    ones = (pow(10, k, M) - 1) % M * 111111112 % M
    return digit_sum % M * ways % M * ones % M
