static long long gcdOf(long long a, long long b) {
    while (b != 0) {
        long long t = a % b;
        a = b;
        b = t;
    }
    return a;
}

int solve(vector<int>& nums, int k) {
    int n = (int)nums.size();
    long long best = 0;
    for (int i = 0; i < n; i++) {
        long long g = 0, sum = 0;
        for (int j = i; j < n; j++) {
            g = gcdOf(g, nums[j]);
            sum += nums[j];
            if (j - i + 1 >= k) best = max(best, sum * g);
        }
    }
    return (int)best;
}
