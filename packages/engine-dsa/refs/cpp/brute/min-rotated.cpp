int solve(vector<int>& nums) {
    int mn = nums[0];
    for (size_t i = 1; i < nums.size(); i++) if (nums[i] < mn) mn = nums[i];
    return mn;
}
