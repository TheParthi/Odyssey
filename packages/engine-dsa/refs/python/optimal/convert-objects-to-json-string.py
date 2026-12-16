from typing import Any


def solve(value: Any) -> Any:
    parts = []

    def num(v):
        if isinstance(v, float) and v.is_integer() and abs(v) < 1e21:
            return str(int(v))
        return repr(v)

    def write(v):
        if v is None:
            parts.append('null')
        elif isinstance(v, bool):
            parts.append('true' if v else 'false')
        elif isinstance(v, (int, float)):
            parts.append(num(v))
        elif isinstance(v, str):
            parts.append('"' + v + '"')
        elif isinstance(v, list):
            parts.append('[')
            for i, x in enumerate(v):
                if i > 0:
                    parts.append(',')
                write(x)
            parts.append(']')
        else:
            parts.append('{')
            for i, (k, x) in enumerate(v.items()):
                if i > 0:
                    parts.append(',')
                parts.append('"' + k + '":')
                write(x)
            parts.append('}')

    write(value)
    return ''.join(parts)
