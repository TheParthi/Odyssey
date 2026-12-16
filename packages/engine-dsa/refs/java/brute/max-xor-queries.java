import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int x = queries[q][0], m = queries[q][1], best = -1;
            for (int v : nums) if (v <= m) best = Math.max(best, x ^ v);
            ans[q] = best;
        }
        return ans;
    }
}
