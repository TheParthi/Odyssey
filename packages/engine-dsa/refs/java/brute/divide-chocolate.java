import java.util.*;

class Solution {
    public int solve(int[] sweetness, int k) {
        long total = 0;
        for (int v : sweetness) {
            total += v;
        }
        for (long x = total / (k + 1); x > 1; x--) {
            int pieces = 0;
            long cur = 0;
            for (int v : sweetness) {
                cur += v;
                if (cur >= x) {
                    pieces++;
                    cur = 0;
                }
            }
            if (pieces >= k + 1) {
                return (int) x;
            }
        }
        return 1;
    }
}
