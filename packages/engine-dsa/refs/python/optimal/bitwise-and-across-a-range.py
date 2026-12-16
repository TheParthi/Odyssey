def solve(left: int, right: int) -> int:
    a, b, shift = left, right, 0
    while a != b:
        a >>= 1
        b >>= 1
        shift += 1
    return a << shift
