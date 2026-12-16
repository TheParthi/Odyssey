import java.util.*;

class Solution {
    int[] memo;
    int grundy(int m) {
        if (m == 1) return 0;
        if (m == 2) return 1;
        if (memo[m] != -1) return memo[m];
        return memo[m] = (grundy(m - 2) + 1) ^ (grundy(m - 1) + 1);
    }
    public boolean solve(int n) { memo = new int[n + 1]; Arrays.fill(memo, -1); return grundy(n) != 0; }
}
