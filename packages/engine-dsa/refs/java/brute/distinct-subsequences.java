import java.util.*;

class Solution {
    private static final int MOD = 1000000007;
    private String s, t;

    private int ways(int i, int j) {
        if (j == 0) return 1;
        if (i < j) return 0;
        if (s.charAt(i - 1) == t.charAt(j - 1)) return (int) (((long) ways(i - 1, j - 1) + ways(i - 1, j)) % MOD);
        return ways(i - 1, j);
    }

    public int solve(String s, String t) {
        this.s = s;
        this.t = t;
        return ways(s.length(), t.length());
    }
}
