static int countWays(const vector<int>& nums, vector<vector<int>>& memo, int i, int t) {
    if (i < 0) return t == 0 ? 1 : 0;
    if (memo[i][t] != -1) return memo[i][t];
    return memo[i][t] = (int)(((long long)countWays(nums, memo, i - 1, t) + (nums[i] <= t ? countWays(nums, memo, i - 1, t - nums[i]) : 0)) % 1000000007LL);
}

int solve(vector<int>& nums, int k) {
    int goal = k;
    vector<vector<int>> memo(nums.size(), vector<int>(goal + 1, -1));
    return countWays(nums, memo, (int)nums.size() - 1, goal);
}
