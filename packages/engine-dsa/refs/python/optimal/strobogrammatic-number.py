def solve(num: str) -> bool:
    turn = {'0': '0', '1': '1', '6': '9', '8': '8', '9': '6'}
    lo, hi = 0, len(num) - 1
    while lo <= hi:
        if turn.get(num[lo]) != num[hi]:
            return False
        lo += 1
        hi -= 1
    return True
