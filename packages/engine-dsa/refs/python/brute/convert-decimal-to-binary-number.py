def solve(n: int) -> str:
    place = 1
    while place * 2 <= n:
        place *= 2
    left = n
    out = ''
    while place >= 1:
        if left >= place:
            left -= place
            out += '1'
        else:
            out += '0'
        place = place // 2
    return out
