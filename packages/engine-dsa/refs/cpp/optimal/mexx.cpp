int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> dp(n + 1, 0);
    for (int i = n - 1; i >= 0; i--) {
        vector<bool> seen(n + 2, false);
        int mex = 0;
        for (int j = i; j < n; j++) {
            if (nums[j] < n + 2) seen[nums[j]] = true;
            while (seen[mex]) mex++;
            dp[i] = max(dp[i], mex + dp[j + 1]);
        }
    }
    return dp[0];
}
