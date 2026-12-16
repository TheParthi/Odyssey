int solve(vector<int>& nums) {
    vector<bool> seen(nums.size(), false);
    int i = 0;
    while (!seen[nums[i]]) { seen[nums[i]] = true; i++; }
    return nums[i];
}
