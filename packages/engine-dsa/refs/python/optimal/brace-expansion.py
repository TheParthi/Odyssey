from typing import List


def solve(s: str) -> List[str]:
    groups = []
    i = 0
    while i < len(s):
        if s[i] == '{':
            close = s.index('}', i)
            groups.append(sorted(s[i + 1:close].split(',')))
            i = close + 1
        else:
            groups.append([s[i]])
            i += 1
    out = []

    def walk(g, path):
        if g == len(groups):
            out.append(path)
            return
        for c in groups[g]:
            walk(g + 1, path + c)

    walk(0, '')
    return out
