int solve(vector<int>& nums, int k) {
    int need = k;
    for (size_t i = 1; i < nums.size(); i++) {
        int gap = nums[i] - nums[i - 1] - 1;
        if (need <= gap) return nums[i - 1] + need;
        need -= gap;
    }
    return nums.back() + need;
}
