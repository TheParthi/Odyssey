from typing import Any, List, Optional


def solve(pid: List[int], ppid: List[int], kill: int) -> List[int]:
    dead = [kill]
    grew = True
    while grew:
        grew = False
        for i in range(len(pid)):
            if ppid[i] in dead and pid[i] not in dead:
                dead.append(pid[i])
                grew = True
    return dead
