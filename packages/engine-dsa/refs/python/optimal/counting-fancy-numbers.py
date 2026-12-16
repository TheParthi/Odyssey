def is_good(num: int) -> bool:
    text = str(num)
    up = down = True
    for i in range(1, len(text)):
        if text[i] <= text[i - 1]:
            up = False
        if text[i] >= text[i - 1]:
            down = False
    return up or down


def good_sums_up_to(x: int) -> int:
    free = {}
    tight = 0
    for ch in str(x):
        dx = int(ch)
        nxt = {}
        for s, c in free.items():
            for d in range(10):
                nxt[s + d] = nxt.get(s + d, 0) + c
        for d in range(dx):
            nxt[tight + d] = nxt.get(tight + d, 0) + 1
        free = nxt
        tight += dx
    free[tight] = free.get(tight, 0) + 1
    return sum(c for s, c in free.items() if is_good(s))


def solve(l: int, r: int) -> int:
    count = good_sums_up_to(r) - good_sums_up_to(l - 1)
    stack = [(d, d, 0) for d in range(1, 10) if d <= r]
    while stack:
        v, ds, direction = stack.pop()
        if v >= l and not is_good(ds):
            count += 1
        last = v % 10
        if direction >= 0:
            d = last + 1
            while d <= 9 and v * 10 + d <= r:
                stack.append((v * 10 + d, ds + d, 1))
                d += 1
        if direction <= 0:
            d = 0
            while d < last and v * 10 + d <= r:
                stack.append((v * 10 + d, ds + d, -1))
                d += 1
    return count
