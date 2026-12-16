class Solution {
    public int solve(int n, int m, int k, int[] source, int[] dest) {
        final long MOD = 1000000007L;
        long same = 0, inRow = 0, inCol = 0, other = 0;
        if (source[0] == dest[0] && source[1] == dest[1]) same = 1;
        else if (source[0] == dest[0]) inRow = 1;
        else if (source[1] == dest[1]) inCol = 1;
        else other = 1;
        for (int s = 0; s < k; s++) {
            long a = (inRow + inCol) % MOD;
            long b = ((same * (m - 1) + inRow * (m - 2) + other) % MOD + MOD) % MOD;
            long c = ((same * (n - 1) + inCol * (n - 2) + other) % MOD + MOD) % MOD;
            long d = ((inRow * (n - 1) % MOD + inCol * (m - 1) % MOD + other * (n + m - 4) % MOD) % MOD + MOD) % MOD;
            same = a; inRow = b; inCol = c; other = d;
        }
        return (int) same;
    }
}
