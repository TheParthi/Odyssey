int solve(vector<int>& nums) {
    int ops = 0;
    for (size_t i = 1; i < nums.size(); i++) if (nums[i] != nums[i - 1]) ops++;
    return ops;
}
