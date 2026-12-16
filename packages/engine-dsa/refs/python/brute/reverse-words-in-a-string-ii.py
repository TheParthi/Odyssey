from typing import Any, List, Optional


def solve(s: List[str]) -> List[str]:
    words = []
    cur = []
    for c in s:
        if c == ' ':
            words.append(''.join(cur))
            cur = []
        else:
            cur.append(c)
    words.append(''.join(cur))
    pos = 0
    for w in range(len(words) - 1, -1, -1):
        for ch in words[w]:
            s[pos] = ch
            pos += 1
        if w > 0:
            s[pos] = ' '
            pos += 1
    return s
