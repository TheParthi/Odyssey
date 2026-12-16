int solve(vector<int>& nums, int k) {
    int count = 0, n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            long long sum = 0;
            for (int x = i; x <= j; x++) sum += nums[x];
            if (sum == k) count++;
        }
    return count;
}
