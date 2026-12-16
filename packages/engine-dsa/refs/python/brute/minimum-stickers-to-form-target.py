from typing import List


def solve(stickers: List[str], target: str) -> int:
    def go(need):
        if need == '':
            return 0
        best = float('inf')
        for st in stickers:
            if need[0] not in st:
                continue
            rest = need
            for ch in st:
                rest = rest.replace(ch, '', 1)
            sub = go(rest)
            if sub + 1 < best:
                best = sub + 1
        return best

    total = go(''.join(sorted(target)))
    return -1 if total == float('inf') else total
