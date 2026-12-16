static int tsWays(const vector<int>& nums, vector<vector<int>>& memo, int i, int rem) {
    if (i == (int)nums.size()) return rem == 0 ? 1 : 0;
    if (memo[i][rem] != -1) return memo[i][rem];
    int count = tsWays(nums, memo, i + 1, rem);
    if (nums[i] <= rem) count += tsWays(nums, memo, i + 1, rem - nums[i]);
    return memo[i][rem] = count;
}

int solve(vector<int>& nums, int target) {
    int total = 0;
    for (int x : nums) total += x;
    int t = abs(target);
    if (total < t || (total - t) % 2 != 0) return 0;
    int need = (total - t) / 2;
    vector<vector<int>> memo(nums.size(), vector<int>(need + 1, -1));
    return tsWays(nums, memo, 0, need);
}
