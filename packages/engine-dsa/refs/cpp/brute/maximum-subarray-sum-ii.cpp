long long solve(vector<int>& nums, int a, int b) {
    long long best = LLONG_MIN;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = 0;
        for (int j = i; j < n && j - i + 1 <= b; j++) {
            sum += nums[j];
            if (j - i + 1 >= a && sum > best) best = sum;
        }
    }
    return best;
}
