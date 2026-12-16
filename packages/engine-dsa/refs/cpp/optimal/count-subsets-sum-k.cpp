int solve(vector<int>& nums, int k) {
    const int MOD = 1000000007;
    vector<int> ways(k + 1, 0);
    ways[0] = 1;
    for (int x : nums) {
        for (int t = k; t >= x; t--) ways[t] = (ways[t] + ways[t - x]) % MOD;
    }
    return ways[k];
}
