from typing import Any, List, Optional

import re


def _abbreviate(word, mask):
    out = ''
    run = 0
    for i, ch in enumerate(word):
        if (mask >> i) & 1:
            if run > 0:
                out += str(run)
            out += ch
            run = 0
        else:
            run += 1
    if run > 0:
        out += str(run)
    return out


def _matches(abbr, word):
    p = q = num = 0
    while p < len(abbr):
        ch = abbr[p]
        if '0' <= ch <= '9':
            num = num * 10 + int(ch)
            p += 1
        else:
            q += num
            num = 0
            if q >= len(word) or word[q] != ch:
                return False
            p += 1
            q += 1
    return q + num == len(word)


def solve(target: str, dictionary: List[str]) -> str:
    m = len(target)
    best = ''
    best_len = m + 1
    for mask in range(1 << m):
        s = _abbreviate(target, mask)
        length = len(re.sub(r'[0-9]+', '#', s))
        free = True
        for w in dictionary:
            if _matches(s, w):
                free = False
        if free and (length < best_len or (length == best_len and s < best)):
            best = s
            best_len = length
    return best
