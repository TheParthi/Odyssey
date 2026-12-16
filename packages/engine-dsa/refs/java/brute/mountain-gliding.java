import java.util.*;

class Solution {
    public int solve(int[] heights) {
        int n = heights.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(heights[a], heights[b]));
        int[] dp = new int[n];
        int answer = 0;
        for (int i : order) {
            int best = 0;
            for (int j = i - 1; j >= 0 && heights[j] < heights[i]; j--) best = Math.max(best, dp[j]);
            for (int j = i + 1; j < n && heights[j] < heights[i]; j++) best = Math.max(best, dp[j]);
            dp[i] = best + 1;
            answer = Math.max(answer, dp[i]);
        }
        return answer;
    }
}
