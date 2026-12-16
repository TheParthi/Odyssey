static long long gcdll(long long a, long long b) { while (b > 0) { long long t = a % b; a = b; b = t; } return a; }

int solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> suf(n + 1, 0);
    for (int i = n - 1; i >= 0; i--) suf[i] = gcdll(nums[i], suf[i + 1]);
    long long ans = 0;
    for (int i = 0; i < n - 1; i++) {
        long long a = gcdll(nums[i], suf[i + 1]);
        long long lcm = (nums[i] / a) * suf[i + 1];
        ans = gcdll(ans, lcm);
    }
    return (int)ans;
}
