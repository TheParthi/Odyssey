static int kthBit(const vector<int>& cnt, int m, int t) {
    int top = 1;
    while (top * 2 <= m) top *= 2;
    int p = 0;
    for (int step = top; step > 0; step >>= 1) {
        if (p + step <= m && cnt[p + step] < t) { p += step; t -= cnt[p]; }
    }
    return p + 1;
}

vector<int> solve(vector<int>& nums, int k) {
    vector<int> vals(nums.begin(), nums.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = vals.size();
    vector<int> cnt(m + 1, 0);
    vector<long long> sum(m + 1, 0);
    auto pos = [&](int x) { return int(lower_bound(vals.begin(), vals.end(), x) - vals.begin()) + 1; };
    auto add = [&](int p, int c) { for (int j = p; j <= m; j += j & -j) { cnt[j] += c; sum[j] += (long long)c * vals[p - 1]; } };
    vector<int> out;
    long long total = 0;
    for (int r = 0; r < (int)nums.size(); r++) {
        add(pos(nums[r]), 1);
        total += nums[r];
        if (r >= k) { add(pos(nums[r - k]), -1); total -= nums[r - k]; }
        if (r >= k - 1) {
            int p = kthBit(cnt, m, (k + 1) >> 1);
            long long med = vals[p - 1], lc = 0, ls = 0;
            for (int j = p; j > 0; j -= j & -j) { lc += cnt[j]; ls += sum[j]; }
            out.push_back((int)(med * lc - ls + (total - ls) - med * (k - lc)));
        }
    }
    return out;
}
