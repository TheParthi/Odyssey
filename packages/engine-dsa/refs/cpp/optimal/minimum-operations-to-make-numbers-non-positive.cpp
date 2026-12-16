int solve(vector<int>& nums, int x, int y) {
    long long mx = 0;
    for (int v : nums) mx = max(mx, (long long)v);
    long long lo = 1, hi = max(1LL, (mx + y - 1) / y);
    while (lo < hi) {
        long long mid = (lo + hi) / 2, need = 0;
        for (int v : nums)
            if (v > mid * y) need += (v - mid * y + (x - y) - 1) / (x - y);
        if (need <= mid) hi = mid; else lo = mid + 1;
    }
    return (int)lo;
}
