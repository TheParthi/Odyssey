def solve(left: int, right: int) -> int:
    res = left
    for x in range(left + 1, right + 1):
        res &= x
        if res == 0:
            break
    return res
