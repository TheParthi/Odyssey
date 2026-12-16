import java.util.*;

class Solution {
    public String solve(int n, int k, int[] moves) {
        boolean[] win = new boolean[k + 1];
        for (int t = 1; t <= k; t++)
            for (int i = 0; i < n; i++) {
                if (moves[i] > t) break;
                if (!win[t - moves[i]]) { win[t] = true; break; }
            }
        return win[k] ? "First" : "Second";
    }
}
