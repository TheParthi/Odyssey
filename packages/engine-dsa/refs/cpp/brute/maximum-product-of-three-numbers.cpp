int solve(vector<int>& nums) {
    int n = (int)nums.size();
    long long best = LLONG_MIN;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = j + 1; k < n; k++) {
                long long p = (long long)nums[i] * nums[j] * nums[k];
                if (p > best) best = p;
            }
    return (int)best;
}
