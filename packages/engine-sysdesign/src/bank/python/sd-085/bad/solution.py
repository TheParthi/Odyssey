# Planted bug: an entry from an older term is committed just by counting replicas.
"""sd-085 Raft commit index: the highest index on a majority whose entry is from the current term."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    terms = input["terms"]
    last = len(terms)
    match = [last, *input["followerMatch"]]
    for m in input["followerMatch"]:
        if not _is_whole(m) or m < 0 or m > last:
            raise ValueError(f"matchIndex {m} must be between 0 and {last}")
    ci = input["commitIndex"]
    if not _is_whole(ci) or ci < 0 or ci > last:
        raise ValueError("commitIndex must be within the log")
    majority_match = sorted(match, reverse=True)[len(match) // 2]
    for n in range(last, int(ci), -1):
        count = sum(1 for m in match if m >= n)
        if count * 2 > len(match):
            return {"commitIndex": n, "majorityMatch": majority_match}
    return {"commitIndex": ci, "majorityMatch": majority_match}
