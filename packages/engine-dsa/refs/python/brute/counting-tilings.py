def solve(n: int, m: int) -> int:
    filled = [False] * (n * m)
    count = 0

    def place(pos):
        nonlocal count
        if pos == n * m:
            count += 1
            return
        if filled[pos]:
            place(pos + 1)
            return
        r, c = divmod(pos, m)
        if c + 1 < m and not filled[pos + 1]:
            filled[pos] = filled[pos + 1] = True
            place(pos + 2)
            filled[pos] = filled[pos + 1] = False
        if r + 1 < n:
            filled[pos] = filled[pos + m] = True
            place(pos + 1)
            filled[pos] = filled[pos + m] = False

    place(0)
    return count
