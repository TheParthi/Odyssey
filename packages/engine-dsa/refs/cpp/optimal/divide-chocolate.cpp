int solve(vector<int>& sweetness, int k) {
    long long total = 0;
    for (int s : sweetness) total += s;
    long long lo = 1, hi = total / (k + 1), best = 1;
    while (lo <= hi) {
        long long mid = (lo + hi) / 2, pieces = 0, cur = 0;
        for (int s : sweetness) { cur += s; if (cur >= mid) { pieces++; cur = 0; } }
        if (pieces >= k + 1) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return (int)best;
}
