int solve(vector<int>& nums) {
    int blocks = 1;
    for (size_t i = 1; i < nums.size(); i++) if (nums[i] != nums[i - 1]) blocks++;
    return blocks;
}
