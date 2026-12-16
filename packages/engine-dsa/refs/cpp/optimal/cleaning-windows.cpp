int solve(vector<int>& windows, int h) {
    if ((long long)windows.size() > h) return -1;
    int lo = 1, hi = 0;
    for (int x : windows) hi = max(hi, x);
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        long long hours = 0;
        for (int x : windows) hours += (x + (long long)mid - 1) / mid;
        if (hours <= h) hi = mid; else lo = mid + 1;
    }
    return lo;
}
