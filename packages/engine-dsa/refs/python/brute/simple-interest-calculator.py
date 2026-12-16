def solve(P: int, R: int, Y: int) -> str:
    cents = 0
    for _ in range(Y):
        cents += P * R
    whole = cents // 100
    rest = cents % 100
    return str(whole) + '.' + str(rest).rjust(2, '0')
