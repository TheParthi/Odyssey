int solve(vector<int>& nums, int k) {
    for (int x : nums) if (x == 0) return 1;
    int count = 1;
    long long cur = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        if (cur * nums[i] <= k) cur = cur * nums[i];
        else {
            cur = nums[i];
            count++;
        }
    }
    return count;
}
