class Solution {
    static final long MOD = 1000000007L;
    long ways(int m) {
        if (m == 0) return 1;
        long total = 0;
        for (int a = 0; a < m; a += 2) total = (total + ways(a) * ways(m - 2 - a)) % MOD;
        return total;
    }
    public int solve(int numPeople) { return (int) ways(numPeople); }
}
