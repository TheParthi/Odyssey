int solve(vector<int>& nums, int k) {
    int total = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        int x = 0;
        for (size_t j = i; j < nums.size(); j++) { x ^= nums[j]; if (x >= k) total++; }
    }
    return total;
}
