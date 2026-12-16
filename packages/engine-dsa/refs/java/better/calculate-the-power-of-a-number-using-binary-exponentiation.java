class Solution {
    static final long MOD = 1000000007L;
    long base;
    long power(long e) {
        if (e == 0) return 1;
        long half = power(e / 2);
        long sq = half * half % MOD;
        if (e % 2 == 1) return sq * base % MOD;
        return sq;
    }
    public int solve(int x, int n) { base = x % MOD; return (int) power(n); }
}
