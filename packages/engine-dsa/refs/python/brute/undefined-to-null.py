import json
from typing import Any


def solve(obj: Any) -> Any:
    text = json.dumps(obj)
    fixed = 'null'.join(text.split('"<undefined>"'))
    return json.loads(fixed)
