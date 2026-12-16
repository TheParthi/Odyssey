long long solve(vector<int>& nums) {
    long long best = nums[0];
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            long long sum = 0; int sign = 1;
            for (int k = i; k <= j; k++) { sum += sign * nums[k]; sign = -sign; }
            if (sum > best) best = sum;
        }
    return best;
}
