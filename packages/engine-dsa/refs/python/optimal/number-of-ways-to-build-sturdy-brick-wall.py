from typing import List


def solve(height: int, width: int, bricks: List[int]) -> int:
    MOD = 1000000007
    rows = []

    def build(pos, mask):
        if pos == width:
            rows.append(mask)
            return
        for b in bricks:
            if pos + b <= width:
                build(pos + b, mask | (1 << (pos + b)) if pos + b < width else mask)

    build(0, 0)
    ways = [1] * len(rows)
    for _ in range(1, height):
        nxt = [0] * len(rows)
        for a in range(len(rows)):
            for c in range(len(rows)):
                if rows[a] & rows[c] == 0:
                    nxt[c] = (nxt[c] + ways[a]) % MOD
        ways = nxt
    return sum(ways) % MOD
