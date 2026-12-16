def solve(s: str) -> int:
    if len(s) % 2 == 1:
        return -1
    open_ = flips = 0
    for ch in s:
        if ch == '(':
            open_ += 1
        elif open_ > 0:
            open_ -= 1
        else:
            flips += 1
            open_ = 1
    return flips + open_ // 2
