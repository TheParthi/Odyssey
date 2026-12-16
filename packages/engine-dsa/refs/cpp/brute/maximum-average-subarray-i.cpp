double solve(vector<int>& nums, int k) {
    long long best = LLONG_MIN;
    for (int i = 0; i + k <= (int)nums.size(); i++) {
        long long sum = 0;
        for (int j = i; j < i + k; j++) sum += nums[j];
        if (sum > best) best = sum;
    }
    return (double)best / k;
}
