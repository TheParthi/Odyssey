int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    long long even = 0, odd = 0;
    for (int x : nums) {
        long long ne, no;
        if (x % 2 == 0) { ne = (2 * even + 1) % MOD; no = (2 * odd) % MOD; }
        else { ne = (even + odd) % MOD; no = (odd + even + 1) % MOD; }
        even = ne; odd = no;
    }
    return (int)odd;
}
