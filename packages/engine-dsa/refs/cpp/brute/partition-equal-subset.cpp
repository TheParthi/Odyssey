static bool subsetCan(const vector<int>& nums, int i, int t) {
    if (i < 0 || t == 0) return t == 0;
    return subsetCan(nums, i - 1, t) || (nums[i] <= t && subsetCan(nums, i - 1, t - nums[i]));
}

bool solve(vector<int>& nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 == 1) return false;
    return subsetCan(nums, (int)nums.size() - 1, total / 2);
}
