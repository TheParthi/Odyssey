int solve(vector<int>& ribbons, int k) {
    int lo = 0, hi = 0;
    for (int r : ribbons) hi = max(hi, r);
    while (lo < hi) {
        int mid = (int)(((long long)lo + hi + 1) / 2);
        long long pieces = 0;
        for (int r : ribbons) pieces += r / mid;
        if (pieces >= k) lo = mid; else hi = mid - 1;
    }
    return lo;
}
