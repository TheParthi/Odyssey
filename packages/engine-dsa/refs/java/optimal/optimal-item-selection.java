import java.util.*;

class Solution {
    public int solve(int n, int w, int[] weights, int[] values) {
        int total = 0;
        for (int v : values) total += v;
        long[] least = new long[total + 1];
        Arrays.fill(least, (long) w + 1);
        least[0] = 0;
        int top = 0;
        for (int i = 0; i < n; i++) {
            top += values[i];
            for (int v = top; v >= values[i]; v--) {
                long cand = least[v - values[i]] + weights[i];
                if (cand < least[v]) least[v] = cand;
            }
        }
        for (int v = total; v >= 0; v--) if (least[v] <= w) return v;
        return 0;
    }
}
