def solve(n: int) -> bool:
    turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6]
    rotated = 0
    m = n
    while m > 0:
        digit = m % 10
        if turn[digit] == -1:
            return False
        rotated = rotated * 10 + turn[digit]
        m //= 10
    return rotated != n
