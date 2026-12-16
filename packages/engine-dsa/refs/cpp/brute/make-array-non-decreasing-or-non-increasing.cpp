static long long dpCost(const vector<int>& arr, const vector<int>& vals) {
    size_t m = vals.size();
    if (m == 0) return 0;
    vector<long long> dp(m, 0), next(m);
    for (int x : arr) {
        long long best = LLONG_MAX;
        for (size_t j = 0; j < m; j++) {
            best = min(best, dp[j]);
            next[j] = best + llabs((long long)x - vals[j]);
        }
        dp.swap(next);
    }
    return *min_element(dp.begin(), dp.end());
}

int solve(vector<int>& nums) {
    vector<int> vals(nums.begin(), nums.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    vector<int> rev(nums.rbegin(), nums.rend());
    return (int)min(dpCost(nums, vals), dpCost(rev, vals));
}
