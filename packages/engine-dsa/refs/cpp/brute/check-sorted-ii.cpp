static bool go(const vector<int>& nums, int i) {
    if (i >= (int)nums.size() - 1) return true;
    if (nums[i] > nums[i + 1]) return false;
    return go(nums, i + 1);
}

bool solve(vector<int>& nums) {
    return go(nums, 0);
}
