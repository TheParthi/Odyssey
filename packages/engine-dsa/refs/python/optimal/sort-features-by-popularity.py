from typing import List


def solve(features: List[str], responses: List[str]) -> List[str]:
    pop = {f: 0 for f in features}
    for r in responses:
        for w in set(r.split(' ')):
            if w in pop:
                pop[w] += 1
    pos = {f: i for i, f in enumerate(features)}
    return sorted(features, key=lambda f: (-pop[f], pos[f]))
