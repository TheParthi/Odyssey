long long solve(vector<int>& nums) {
    long long best = nums[0];
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = 0; int sign = 1;
        for (int j = i; j < n; j++) { sum += sign * nums[j]; sign = -sign; best = max(best, sum); }
    }
    return best;
}
