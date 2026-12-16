from typing import Any, List, Optional


class Solution:
    def __init__(self):
        self.orders = []

    def add(self, a1: int, a2: str, a3: int) -> None:
        self.orders.append({'id': a1, 'type': a2, 'price': a3, 'active': True})

    def get(self, a1: str, a2: int) -> List[int]:
        return [o['id'] for o in self.orders
                if o['active'] and o['type'] == a1 and o['price'] == a2]

    def modify(self, a1: int, a2: int) -> None:
        for o in self.orders:
            if o['id'] == a1:
                o['price'] = a2

    def cancel(self, a1: int) -> None:
        for o in self.orders:
            if o['id'] == a1:
                o['active'] = False
