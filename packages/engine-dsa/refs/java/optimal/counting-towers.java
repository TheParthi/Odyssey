import java.util.*;

class Solution {
    public int solve(int n) {
        final long MOD = 1000000007L;
        long wide = 1, split = 1;
        for (int h = 2; h <= n; h++) {
            long nw = (2 * wide + split) % MOD;
            long ns = (wide + 4 * split) % MOD;
            wide = nw; split = ns;
        }
        return (int) ((wide + split) % MOD);
    }
}
