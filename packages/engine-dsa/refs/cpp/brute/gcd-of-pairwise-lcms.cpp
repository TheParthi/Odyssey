int solve(vector<int>& nums) {
    long long ans = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        for (size_t j = i + 1; j < nums.size(); j++) {
            long long x = nums[i], y = nums[j];
            while (y > 0) {
                long long t = x % y;
                x = y;
                y = t;
            }
            long long lcm = (nums[i] / x) * nums[j];
            long long g = ans, h = lcm;
            while (h > 0) {
                long long t = g % h;
                g = h;
                h = t;
            }
            ans = g;
        }
    }
    return (int) ans;
}
