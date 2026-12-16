int solve(vector<int>& nums, int k) {
    int total = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int odd = 0;
        for (int j = i; j < n; j++) {
            odd += nums[j] % 2;
            if (odd == k) total++;
        }
    }
    return total;
}
