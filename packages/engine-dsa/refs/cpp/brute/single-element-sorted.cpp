int solve(vector<int>& nums) {
    for (int i = 0; i + 1 < (int)nums.size(); i += 2) if (nums[i] != nums[i + 1]) return nums[i];
    return nums.back();
}
