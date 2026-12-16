int solve(vector<int>& nums, int target) {
    int total = 0;
    for (int x : nums) total += x;
    int t = abs(target);
    if (total < t || (total - t) % 2 != 0) return 0;
    int need = (total - t) / 2;
    vector<long long> dp(need + 1, 0);
    dp[0] = 1;
    for (int x : nums) {
        for (int s = need; s >= x; s--) dp[s] += dp[s - x];
    }
    return (int)dp[need];
}
