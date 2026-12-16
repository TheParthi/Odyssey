static long long pickOSB(vector<int>& a, int i, long long sum) {
    const long long MOD = 1000000007LL;
    if (i == (int)a.size()) return sum % 2 == 1 ? 1 : 0;
    return (pickOSB(a, i + 1, sum) + pickOSB(a, i + 1, sum + a[i])) % MOD;
}

int solve(vector<int>& nums) { return (int)pickOSB(nums, 0, 0); }
