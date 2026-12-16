def solve(n: int) -> bool:
    digits = 0
    rest = n
    while rest > 0:
        digits += 1
        rest = rest // 10
    total = 0
    for k in range(digits):
        place = 1
        for _ in range(k):
            place *= 10
        total += (n // place) % 10
    return n % total == 0
