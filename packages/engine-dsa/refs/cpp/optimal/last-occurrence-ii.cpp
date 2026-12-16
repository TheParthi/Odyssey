static int last_back(const vector<int>& nums, int target, int i) {
    if (i < 0) return -1;
    if (nums[i] == target) return i;
    return last_back(nums, target, i - 1);
}

int solve(vector<int>& nums, int target) {
    return last_back(nums, target, (int)nums.size() - 1);
}
