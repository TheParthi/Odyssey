from typing import List


def solve(username: List[str], timestamp: List[int], website: List[str]) -> List[str]:
    order = sorted(range(len(username)), key=lambda i: timestamp[i])
    by_user = {}
    for i in order:
        by_user.setdefault(username[i], []).append(website[i])
    score = {}
    for sites in by_user.values():
        mine = set()
        m = len(sites)
        for a in range(m):
            for b in range(a + 1, m):
                for c in range(b + 1, m):
                    mine.add(sites[a] + ' ' + sites[b] + ' ' + sites[c])
        for key in mine:
            score[key] = score.get(key, 0) + 1
    best = ''
    best_score = 0
    for key, s in score.items():
        if s > best_score or (s == best_score and key < best):
            best = key
            best_score = s
    return best.split(' ')
