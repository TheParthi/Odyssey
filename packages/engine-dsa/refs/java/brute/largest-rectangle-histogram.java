import java.util.*;

class Solution {
    public int solve(int[] heights) {
        long best = 0;
        for (int i = 0; i < heights.length; i++) {
            long low = heights[i];
            for (int j = i; j < heights.length; j++) {
                low = Math.min(low, heights[j]);
                best = Math.max(best, low * (j - i + 1));
            }
        }
        return (int) best;
    }
}
