import java.util.*;

class Solution {
    public int solve(int[] nums, int x, int y) {
        int t = 0;
        while (true) {
            t++;
            long need = 0;
            for (int v : nums) {
                long drop = (long) t * y;
                if (v > drop) {
                    long extra = v - drop;
                    need += (extra + (x - y) - 1) / (x - y);
                }
            }
            if (need <= t) {
                return t;
            }
        }
    }
}
