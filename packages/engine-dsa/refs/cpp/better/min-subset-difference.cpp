static int diffBest(const vector<int>& nums, int total, vector<vector<int>>& memo, int i, int a) {
    if (i < 0) return abs(total - 2 * a);
    if (memo[i][a] != -1) return memo[i][a];
    return memo[i][a] = min(diffBest(nums, total, memo, i - 1, a + nums[i]), diffBest(nums, total, memo, i - 1, a));
}

int solve(vector<int>& nums) {
    int total = 0;
    for (int x : nums) total += x;
    vector<vector<int>> memo(nums.size(), vector<int>(total + 1, -1));
    return diffBest(nums, total, memo, (int)nums.size() - 1, 0);
}
