vector<int> solve(vector<int>& nums, int k) {
    int n = nums.size();
    if (n == 0) return nums;
    k %= n;
    for (int r = 0; r < k; r++) {
        int first = nums[0];
        for (int i = 1; i < n; i++) nums[i - 1] = nums[i];
        nums[n - 1] = first;
    }
    return nums;
}
