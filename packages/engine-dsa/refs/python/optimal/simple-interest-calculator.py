def solve(P: int, R: int, Y: int) -> str:
    total = P * R * Y
    sign = '-' if total < 0 else ''
    t = abs(total)
    return f"{sign}{t // 100}.{t % 100:02d}"
