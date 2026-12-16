from typing import List


def solve(words: List[str], s: str) -> str:
    kids = [{}]
    is_end = [False]
    for w in words:
        node = 0
        for ch in w:
            if ch not in kids[node]:
                kids[node][ch] = len(kids)
                kids.append({})
                is_end.append(False)
            node = kids[node][ch]
        is_end[node] = True
    n = len(s)
    bold = [False] * n
    reach = 0
    for i in range(n):
        node = 0
        for j in range(i, n):
            nx = kids[node].get(s[j])
            if nx is None:
                break
            node = nx
            if is_end[node] and j + 1 > reach:
                reach = j + 1
        if i < reach:
            bold[i] = True
    out = []
    for i in range(n):
        if bold[i] and (i == 0 or not bold[i - 1]):
            out.append('<b>')
        out.append(s[i])
        if bold[i] and (i == n - 1 or not bold[i + 1]):
            out.append('</b>')
    return ''.join(out)
