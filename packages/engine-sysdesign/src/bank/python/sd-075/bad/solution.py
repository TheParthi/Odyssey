# Planted bug: a retried complete after success is refused as NoSuchUpload instead of returning the first result.
"""sd-075 Multipart upload (S3 style): parts can be replaced; complete checks order, etags and minimum size; retries are idempotent."""


def fmt(x):
    return str(int(x)) if x == int(x) else repr(x)


def solve(input):
    min_part = input["minPart"]
    if not min_part >= 1:
        raise ValueError("Minimum part size must be at least 1")
    open_uploads, done = {}, {}
    results = []
    for o in input["ops"]:
        op, upload = o["op"], o["upload"]
        parts = open_uploads.get(upload)
        if op == "init":
            open_uploads[upload] = {}
            out = "ok"
        elif op == "abort":
            out = "aborted" if open_uploads.pop(upload, None) is not None else "NoSuchUpload"
        elif op == "part":
            if parts is None:
                out = "NoSuchUpload"
            else:
                parts[o["part"]] = {"etag": o["etag"], "size": o["size"]}
                out = "ok"
        else:
            lst = o["parts"]
            key = ",".join(f"{fmt(n)}:{e}" for n, e in lst)
            prior = done.get(upload)
            if parts is None:
                out = "NoSuchUpload"
            elif any(i > 0 and n <= lst[i - 1][0] for i, (n, _) in enumerate(lst)):
                out = "InvalidPartOrder"
            else:
                bad = next((n for n, e in lst if parts.get(n, {}).get("etag") != e), None)
                small = next((n for i, (n, _) in enumerate(lst) if i < len(lst) - 1 and parts.get(n, {}).get("size", 0) < min_part), None)
                if bad is not None:
                    out = f"InvalidPart {fmt(bad)}"
                elif small is not None:
                    out = f"EntityTooSmall {fmt(small)}"
                else:
                    out = "done " + "+".join(e for _, e in lst)
                    del open_uploads[upload]
                    done[upload] = {"key": key, "result": out}
        results.append(out)
    return results
