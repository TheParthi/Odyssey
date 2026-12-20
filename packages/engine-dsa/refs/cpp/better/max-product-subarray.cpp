long long solve(vector<int>& nums) {
    long long best = LLONG_MIN;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long prod = 1;
        for (int j = i; j < n; j++) {
            prod *= nums[j];
            best = max(best, prod);
        }
    }
    return best;
}
