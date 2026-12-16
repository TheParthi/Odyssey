def solve(num: int) -> int:
    if num < 10:
        return num
    rest, ans, place = num, 0, 1
    for d in range(9, 1, -1):
        while rest % d == 0:
            rest //= d
            ans += d * place
            place *= 10
    if rest != 1:
        return 0
    return 0 if ans > 2147483647 else ans
