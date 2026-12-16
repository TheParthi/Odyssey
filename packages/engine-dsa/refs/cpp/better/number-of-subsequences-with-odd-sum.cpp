static long long waysOSM(vector<int>& a, int i, int parity, vector<long long>& memo) {
    const long long MOD = 1000000007LL;
    if (i == (int)a.size()) return parity;
    int key = 2 * i + parity;
    if (memo[key] != -1) return memo[key];
    long long skip = waysOSM(a, i + 1, parity, memo);
    long long take = waysOSM(a, i + 1, (parity + a[i]) % 2, memo);
    return memo[key] = (skip + take) % MOD;
}

int solve(vector<int>& nums) { vector<long long> memo(2 * (nums.size() + 1), -1); return (int)waysOSM(nums, 0, 0, memo); }
