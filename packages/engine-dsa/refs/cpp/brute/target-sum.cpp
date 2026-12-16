static int tsWays(const vector<int>& nums, int target, int i, int sum) {
    if (i == (int)nums.size()) return sum == target ? 1 : 0;
    return tsWays(nums, target, i + 1, sum + nums[i]) + tsWays(nums, target, i + 1, sum - nums[i]);
}

int solve(vector<int>& nums, int target) {
    return tsWays(nums, target, 0, 0);
}
