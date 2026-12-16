int solve(vector<int>& nums, int d) {
    const int MOD = 1000000007;
    int total = 0;
    for (int x : nums) total += x;
    if (total < d || (total - d) % 2 != 0) return 0;
    int target = (total - d) / 2;
    vector<int> ways(target + 1, 0);
    ways[0] = 1;
    for (int x : nums) {
        for (int t = target; t >= x; t--) ways[t] = (ways[t] + ways[t - x]) % MOD;
    }
    return ways[target];
}
