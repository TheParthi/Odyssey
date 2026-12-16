int solve(vector<int>& nums, vector<int>& queries) {
    int n = nums.size(), m = queries.size(), best = 0;
    vector<vector<int>> f(n + 1, vector<int>(n + 1, 0));
    for (int i = 0; i <= n; i++)
        for (int j = 0; i + j <= n; j++) {
            if (i > 0) { int k = f[i - 1][j]; f[i][j] = max(f[i][j], k < m && nums[i - 1] >= queries[k] ? k + 1 : k); }
            if (j > 0) { int k = f[i][j - 1]; f[i][j] = max(f[i][j], k < m && nums[n - j] >= queries[k] ? k + 1 : k); }
            best = max(best, f[i][j]);
        }
    return best;
}
