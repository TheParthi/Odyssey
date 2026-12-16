import java.util.*;

class Solution {
    public int[] solve(int[] colors, int[][] queries) {
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int i = queries[q][0];
            int c = queries[q][1];
            int best = -1;
            for (int j = 0; j < colors.length; j++) {
                if (colors[j] == c && (best == -1 || Math.abs(i - j) < best)) {
                    best = Math.abs(i - j);
                }
            }
            ans[q] = best;
        }
        return ans;
    }
}
