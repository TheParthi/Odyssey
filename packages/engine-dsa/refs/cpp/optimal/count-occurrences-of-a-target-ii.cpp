static int count_target(const vector<int>& nums, int target, int i, int found) {
    if (i == (int)nums.size()) return found;
    if (nums[i] == target) return count_target(nums, target, i + 1, found + 1);
    return count_target(nums, target, i + 1, found);
}

int solve(vector<int>& nums, int target) {
    return count_target(nums, target, 0, 0);
}
