int solve(vector<int>& nums) {
    int best = nums[0];
    for (size_t i = 1; i < nums.size(); i++) if (nums[i] > best) best = nums[i];
    return best;
}
