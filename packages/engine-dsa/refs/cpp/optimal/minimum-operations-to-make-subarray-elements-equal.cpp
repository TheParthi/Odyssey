int solve(vector<int>& nums, int k) {
    vector<int> vals(nums.begin(), nums.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = vals.size();
    vector<long long> cnt(m + 1, 0), sum(m + 1, 0);
    auto posOf = [&](int x) { return (int)(lower_bound(vals.begin(), vals.end(), x) - vals.begin()) + 1; };
    auto add = [&](int p, int c) {
        for (int j = p; j <= m; j += j & -j) { cnt[j] += c; sum[j] += (long long)c * vals[p - 1]; }
    };
    int top = 1;
    while (top * 2 <= m) top *= 2;
    long long total = 0, best = LLONG_MAX;
    for (int r = 0; r < (int)nums.size(); r++) {
        add(posOf(nums[r]), 1);
        total += nums[r];
        if (r >= k) { add(posOf(nums[r - k]), -1); total -= nums[r - k]; }
        if (r >= k - 1) {
            long long t = (k + 1) >> 1;
            int p = 0;
            for (int step = top; step > 0; step >>= 1)
                if (p + step <= m && cnt[p + step] < t) { p += step; t -= cnt[p]; }
            p++;
            long long med = vals[p - 1], c = 0, s = 0;
            for (int j = p; j > 0; j -= j & -j) { c += cnt[j]; s += sum[j]; }
            long long cost = med * c - s + (total - s) - med * (k - c);
            best = min(best, cost);
        }
    }
    return (int)best;
}
