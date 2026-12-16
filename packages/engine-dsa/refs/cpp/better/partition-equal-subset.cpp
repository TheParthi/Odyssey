static bool subsetCan(const vector<int>& nums, vector<vector<int>>& memo, int i, int t) {
    if (i < 0 || t == 0) return t == 0;
    if (memo[i][t] != -1) return memo[i][t] == 1;
    bool r = subsetCan(nums, memo, i - 1, t) || (nums[i] <= t && subsetCan(nums, memo, i - 1, t - nums[i]));
    memo[i][t] = r ? 1 : 0;
    return r;
}

bool solve(vector<int>& nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 == 1) return false;
    int goal = total / 2;
    vector<vector<int>> memo(nums.size(), vector<int>(goal + 1, -1));
    return subsetCan(nums, memo, (int)nums.size() - 1, goal);
}
