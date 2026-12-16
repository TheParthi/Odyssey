static int diffBest(const vector<int>& nums, int total, int i, int a) {
    if (i < 0) return abs(total - 2 * a);
    return min(diffBest(nums, total, i - 1, a + nums[i]), diffBest(nums, total, i - 1, a));
}

int solve(vector<int>& nums) {
    int total = 0;
    for (int x : nums) total += x;
    return diffBest(nums, total, (int)nums.size() - 1, 0);
}
