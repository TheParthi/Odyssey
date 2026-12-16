from typing import Any, List, Optional


def solve(username: List[str], timestamp: List[int], website: List[str]) -> List[str]:
    order = sorted(range(len(username)), key=lambda i: timestamp[i])
    by_user = {}
    for i in order:
        by_user.setdefault(username[i], []).append(website[i])
    best = None
    best_score = 0
    for sites in by_user.values():
        m = len(sites)
        for a in range(m):
            for b in range(a + 1, m):
                for c in range(b + 1, m):
                    pattern = [sites[a], sites[b], sites[c]]
                    s = 0
                    for other in by_user.values():
                        step = 0
                        for site in other:
                            if step < 3 and site == pattern[step]:
                                step += 1
                        if step == 3:
                            s += 1
                    if s > best_score or (s == best_score and ' '.join(pattern) < ' '.join(best)):
                        best = pattern
                        best_score = s
    return best
