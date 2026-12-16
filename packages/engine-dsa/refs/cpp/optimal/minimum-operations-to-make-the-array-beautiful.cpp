int solve(vector<int>& nums) {
    int cap = 2 * *max_element(nums.begin(), nums.end());
    vector<int> dp(cap, -1);
    dp[nums[0]] = 0;
    for (size_t i = 1; i < nums.size(); i++) {
        vector<int> next(cap, -1);
        for (int p = 1; p < cap; p++) {
            if (dp[p] < 0) continue;
            for (int v = p; v < cap; v += p) {
                if (v < nums[i]) continue;
                int cost = dp[p] + v - nums[i];
                if (next[v] < 0 || cost < next[v]) next[v] = cost;
            }
        }
        dp = next;
    }
    int best = INT_MAX;
    for (int x : dp) if (x >= 0) best = min(best, x);
    return best;
}
