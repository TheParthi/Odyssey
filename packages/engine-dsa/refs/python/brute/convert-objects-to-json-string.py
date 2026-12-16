from typing import Any


def solve(value: Any) -> Any:
    def num(v):
        if isinstance(v, float) and v.is_integer() and abs(v) < 1e21:
            return str(int(v))
        return repr(v)

    def text_of(v):
        if v is None:
            return 'null'
        if isinstance(v, str):
            return '"' + v + '"'
        if isinstance(v, bool):
            return 'true' if v else 'false'
        if isinstance(v, (int, float)):
            return num(v)
        if isinstance(v, list):
            text = '['
            for i, x in enumerate(v):
                if i > 0:
                    text += ','
                text += text_of(x)
            return text + ']'
        text = '{'
        for i, (k, x) in enumerate(v.items()):
            if i > 0:
                text += ','
            text += '"' + k + '":' + text_of(x)
        return text + '}'

    return text_of(value)
