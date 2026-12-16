class Solution {
    public int solve(int x, int n) {
        final long MOD = 1000000007L;
        long base = x % MOD, result = 1;
        for (long t = 0; t < n; t++) result = result * base % MOD;
        return (int) result;
    }
}
