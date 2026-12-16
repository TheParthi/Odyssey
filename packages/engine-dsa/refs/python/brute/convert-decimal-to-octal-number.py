def solve(n: int) -> str:
    place = 1
    while place * 8 <= n:
        place *= 8
    left = n
    out = ''
    while place >= 1:
        d = 0
        while left >= place:
            left -= place
            d += 1
        out += str(d)
        place = place // 8
    return out
