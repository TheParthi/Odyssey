def solve(r: int, c: int) -> int:
    row = [1]
    for i in range(2, r + 1):
        nxt = [1]
        for j in range(1, i - 1):
            nxt.append(row[j - 1] + row[j])
        nxt.append(1)
        row = nxt
    return row[c - 1]
