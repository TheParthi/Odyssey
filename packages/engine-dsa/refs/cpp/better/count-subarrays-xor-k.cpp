int solve(vector<int>& nums, int k) {
    int count = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int xr = 0;
        for (int j = i; j < n; j++) {
            xr ^= nums[j];
            if (xr == k) count++;
        }
    }
    return count;
}
