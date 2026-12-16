import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length;
        int answer = -1;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (prices[i] >= prices[j]) continue;
                for (int k = j + 1; k < n; k++) {
                    if (prices[j] < prices[k]) answer = Math.max(answer, profits[i] + profits[j] + profits[k]);
                }
            }
        }
        return answer;
    }
}
