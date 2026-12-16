def solve(n: int) -> str:
    total = 0
    rest = n
    while rest > 0:
        digit = rest % 10
        fact = 1
        for m in range(2, digit + 1):
            fact *= m
        total += fact
        rest = rest // 10
    return 'Yes' if total == n else 'No'
