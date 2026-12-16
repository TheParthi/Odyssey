from typing import List


class Base:
    def show(self) -> str:
        return "Base show() ran"


class Derived(Base):
    def show(self) -> str:
        return "Derived show() ran"


def solve(kinds: List[str]) -> str:
    shown = []
    for kind in kinds:
        ref: Base = Derived() if kind == "Derived" else Base()
        shown.append(ref.show())
    return "\n".join(shown)
