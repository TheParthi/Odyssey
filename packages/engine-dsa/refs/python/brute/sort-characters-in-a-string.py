from typing import Any, List, Optional


def solve(s: str) -> str:
    a = []
    for ch in s:
        if ('A' <= ch <= 'Z') or ('a' <= ch <= 'z'):
            a.append(ch)
    for i in range(len(a)):
        m = i
        for j in range(i + 1, len(a)):
            if a[j] < a[m]:
                m = j
        a[i], a[m] = a[m], a[i]
    return ''.join(a)
