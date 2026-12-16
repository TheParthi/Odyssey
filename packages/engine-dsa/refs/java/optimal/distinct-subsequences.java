import java.util.*;

class Solution {
    public int solve(String s, String t) {
        final int MOD = 1000000007;
        int m = t.length();
        int[] ways = new int[m + 1];
        ways[0] = 1;
        for (int i = 1; i <= s.length(); i++) {
            for (int j = m; j >= 1; j--) {
                if (s.charAt(i - 1) == t.charAt(j - 1)) ways[j] = (ways[j] + ways[j - 1]) % MOD;
            }
        }
        return ways[m];
    }
}
