from typing import List


def solve(s: str) -> str:
    words: List[str] = []
    cur = ''
    for ch in s + ' ':
        if ch != ' ':
            cur += ch
        elif cur != '':
            words.append(cur)
            cur = ''
    out = ''
    for k in range(len(words) - 1, -1, -1):
        out += ('' if out == '' else ' ') + words[k]
    return out
