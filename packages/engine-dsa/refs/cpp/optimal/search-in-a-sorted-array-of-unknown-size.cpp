int solve(vector<int>& secret, int target) {
    auto get = [&](long long k) -> long long { return k >= (long long)secret.size() ? 2147483647LL : secret[k]; };
    long long lo = 0, hi = 1, v = get(hi);
    while (v < target) { lo = hi; hi *= 2; v = get(hi); }
    while (lo <= hi) {
        long long mid = lo + (hi - lo) / 2;
        v = get(mid);
        if (v == target) return (int)mid;
        if (v < target) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
