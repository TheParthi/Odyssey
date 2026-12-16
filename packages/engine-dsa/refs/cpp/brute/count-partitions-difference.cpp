static int countWays(const vector<int>& nums, int i, int t) {
    if (i < 0) return t == 0 ? 1 : 0;
    return (int)(((long long)countWays(nums, i - 1, t) + (nums[i] <= t ? countWays(nums, i - 1, t - nums[i]) : 0)) % 1000000007LL);
}

int solve(vector<int>& nums, int d) {
    int total = 0;
    for (int x : nums) total += x;
    if (total < d || (total - d) % 2 == 1) return 0;
    return countWays(nums, (int)nums.size() - 1, (total - d) / 2);
}
