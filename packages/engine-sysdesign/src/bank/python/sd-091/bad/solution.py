# Planted bug: an insert exactly at the cursor always moves it right, ignoring the bias.
"""sd-091 Transform a cursor through edits: inserts before it push it right, deletes before it pull it left."""


def solve(input):
    text = input["text"]
    cursor = input["cursor"]
    if cursor < 0 or cursor > len(text):
        raise ValueError("Cursor is outside the document")
    for op in input["ops"]:
        is_delete = op["type"] == "delete"
        pos = op["pos"]
        end = pos + op["len"] if is_delete else pos
        if pos < 0 or end > len(text) or (is_delete and op["len"] < 0):
            raise ValueError(f"Operation at {pos} is outside the document")
        if not is_delete:
            if pos < cursor or (pos == cursor):
                cursor += len(op["text"])
            text = text[:pos] + op["text"] + text[pos:]
        else:
            if cursor >= end:
                cursor -= op["len"]
            elif cursor > pos:
                cursor = pos
            text = text[:pos] + text[end:]
    return {"text": text, "cursor": cursor}
