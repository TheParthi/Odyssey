from typing import Any, List, Optional
class TrafficLight:
    def __init__(self):
        self.green = 1
    def car_arrived(self, car_id, road_id, direction, log):
        road = 'A' if road_id == 1 else 'B'
        if self.green != road_id:
            self.green = road_id
            log.append('Road ' + road + ' turns green')
        log.append('Car ' + str(car_id) + ' crosses road ' + road + ' in direction ' + str(direction))
def solve(cars: List[int], directions: List[int]) -> List[str]:
    light = TrafficLight()
    log = []
    for i in range(len(cars)):
        road_id = 1 if directions[i] <= 2 else 2
        light.car_arrived(cars[i], road_id, directions[i], log)
    return log
