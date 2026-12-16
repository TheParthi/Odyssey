bool canReach(const vector<int>& nums, int i) {
    if (i >= (int)nums.size() - 1) return true;
    for (int step = nums[i]; step >= 1; step--) if (canReach(nums, i + step)) return true;
    return false;
}

bool solve(vector<int>& nums) {
    return canReach(nums, 0);
}
