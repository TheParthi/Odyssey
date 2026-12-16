bool solve(vector<int>& nums, int k) {
    long long most = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) if (nums[j] == nums[i]) count++;
        most = max(most, (long long)count);
    }
    return most * k <= (long long)n;
}
