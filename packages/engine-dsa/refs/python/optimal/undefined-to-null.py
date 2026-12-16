from typing import Any


def solve(obj: Any) -> Any:
    def fix(value):
        if isinstance(value, str) and value == '<undefined>':
            return None
        if isinstance(value, list):
            return [fix(v) for v in value]
        if isinstance(value, dict):
            return {k: fix(v) for k, v in value.items()}
        return value

    return fix(obj)
