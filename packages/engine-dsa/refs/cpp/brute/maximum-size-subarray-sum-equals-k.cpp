int solve(vector<int>& nums, int k) {
    int best = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = 0;
        for (int j = i; j < n; j++) {
            sum += nums[j];
            if (sum == k && j - i + 1 > best) {
                best = j - i + 1;
            }
        }
    }
    return best;
}
