from typing import Any, List, Optional


def solve(cars: List[int], directions: List[int]) -> List[str]:
    log = []
    for i in range(len(cars)):
        road_id = 1 if directions[i] <= 2 else 2
        green = 1
        for p in range(i):
            green = 1 if directions[p] <= 2 else 2
        name = 'A' if road_id == 1 else 'B'
        if green != road_id:
            log.append('Road ' + name + ' turns green')
        log.append('Car ' + str(cars[i]) + ' crosses road ' + name + ' in direction ' + str(directions[i]))
    return log
