static bool subsetCan(const vector<int>& nums, int i, int t) {
    if (i < 0 || t == 0) return t == 0;
    return subsetCan(nums, i - 1, t) || (nums[i] <= t && subsetCan(nums, i - 1, t - nums[i]));
}

bool solve(vector<int>& nums, int target) {
    return subsetCan(nums, (int)nums.size() - 1, target);
}
