int solve(vector<int>& nums, int goal) {
    int total = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int sum = 0;
        for (int j = i; j < n; j++) {
            sum += nums[j];
            if (sum == goal) total++;
        }
    }
    return total;
}
