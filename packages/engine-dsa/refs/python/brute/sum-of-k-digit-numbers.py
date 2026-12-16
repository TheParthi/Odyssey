def solve(l: int, r: int, k: int) -> int:
    M = 1000000007
    m = r - l + 1
    digit_sum = (l + r) * m // 2 % M
    count = 1
    total = 0
    for _ in range(k):
        total = (total * (10 * m) + digit_sum * count) % M
        count = count * m % M
    return total
