double solve(vector<int>& nums, int k) {
    double best = -numeric_limits<double>::infinity();
    int n = (int) nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = 0;
        for (int j = i; j < n; j++) {
            sum += nums[j];
            int len = j - i + 1;
            if (len >= k && (double) sum / len > best) {
                best = (double) sum / len;
            }
        }
    }
    return best;
}
