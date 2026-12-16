def solve(r: int) -> float:
    hundredths = 314 * r * r
    tenths = (hundredths + 5) // 10
    return tenths / 10
