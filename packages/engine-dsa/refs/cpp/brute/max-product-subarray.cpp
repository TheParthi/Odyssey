long long solve(vector<int>& nums) {
    long long best = LLONG_MIN;
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            long long prod = 1;
            for (int k = i; k <= j; k++) prod *= nums[k];
            best = max(best, prod);
        }
    return best;
}
