def solve(road: str, budget: int) -> int:
    n = len(road)
    cnt = [0] * (n + 1)
    ln = 0
    for ch in road:
        if ch == 'x':
            ln += 1
        elif ln > 0:
            cnt[ln] += 1
            ln = 0
    if ln > 0:
        cnt[ln] += 1
    left = budget
    fixed = 0
    L = n
    while L >= 1 and left > 1:
        while cnt[L] > 0 and left >= L + 1:
            fixed += L
            left -= L + 1
            cnt[L] -= 1
        if cnt[L] > 0 and left > 1:
            fixed += left - 1
            left = 0
        L -= 1
    return fixed
