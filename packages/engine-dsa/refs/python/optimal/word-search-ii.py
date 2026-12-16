from typing import List


def solve(board: List[str], words: List[str]) -> List[str]:
    root = {}
    for w in words:
        n = root
        for ch in w:
            n = n.setdefault(ch, {})
        n['$'] = w
    g = [list(r) for r in board]
    found = set()

    def dfs(r, c, n):
        if r < 0 or c < 0 or r >= len(g) or c >= len(g[r]):
            return
        ch = g[r][c]
        if ch not in n:
            return
        n = n[ch]
        if '$' in n:
            found.add(n['$'])
        g[r][c] = '#'
        dfs(r + 1, c, n); dfs(r - 1, c, n); dfs(r, c + 1, n); dfs(r, c - 1, n)
        g[r][c] = ch

    for r in range(len(g)):
        for c in range(len(g[r])):
            dfs(r, c, root)
    return sorted(found)
