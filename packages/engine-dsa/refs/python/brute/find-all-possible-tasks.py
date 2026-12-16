from typing import Any, List, Optional


def solve(tasks: List[str], resources: List[List[str]], available: List[str]) -> List[str]:
    have = set(available)
    done = []
    changed = True
    while changed:
        changed = False
        for i in range(len(tasks)):
            if tasks[i] in have:
                continue
            if all(r in have for r in resources[i]):
                have.add(tasks[i])
                done.append(tasks[i])
                changed = True
    return done
