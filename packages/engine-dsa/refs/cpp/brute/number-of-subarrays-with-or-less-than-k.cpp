int solve(vector<int>& nums, int k) {
    int total = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int cur = 0;
        for (int j = i; j < n; j++) {
            cur |= nums[j];
            if (cur > k) break;
            total++;
        }
    }
    return total;
}
