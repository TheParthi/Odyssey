from typing import List


def solve(s: str) -> List[str]:
    groups = []
    i = 0
    while i < len(s):
        if s[i] == '{':
            close = s.index('}', i)
            groups.append(s[i + 1:close].split(','))
            i = close + 1
        else:
            groups.append([s[i]])
            i += 1
    words = ['']
    for options in groups:
        words = [w + c for w in words for c in options]
    return sorted(words)
