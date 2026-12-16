def solve(n: int, presses: int) -> int:
    width = min(n, 6)
    seen = set()
    for pick in range(16):
        used = (pick & 1) + ((pick >> 1) & 1) + ((pick >> 2) & 1) + ((pick >> 3) & 1)
        if used > presses or (presses - used) % 2 == 1:
            continue
        state = ''
        for label in range(1, width + 1):
            flips = (pick & 1)
            flips += (pick >> 1) & 1 if label % 2 == 0 else (pick >> 2) & 1
            if label % 3 == 1:
                flips += (pick >> 3) & 1
            state += '1' if flips % 2 == 0 else '0'
        seen.add(state)
    return len(seen)
