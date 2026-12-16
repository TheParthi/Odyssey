from typing import Any, List, Optional

def solve(words: List[str], k: int) -> str:
    rules = []
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            s, t = words[i], words[j]
            p = 0
            while p < len(s) and p < len(t) and s[p] == t[p]:
                p += 1
            if p < len(s) and p < len(t):
                rules.append((s[p], t[p]))
            elif len(s) > len(t):
                return ''
    placed = set()
    order = ''
    while len(order) < k:
        pick = ''
        for c in range(k):
            ch = chr(97 + c)
            if ch in placed:
                continue
            if all(y != ch or x in placed for x, y in rules):
                pick = ch
                break
        if pick == '':
            return ''
        placed.add(pick)
        order += pick
    return order
