int solve(vector<int>& nums, int d) {
    int n = (int)nums.size();
    int count = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = j + 1; k < n; k++) {
                long long sum = (long long)nums[i] + nums[j] + nums[k];
                if (sum % d == 0) count++;
            }
    return count;
}
