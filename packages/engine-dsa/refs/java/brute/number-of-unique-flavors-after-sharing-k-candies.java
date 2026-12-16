import java.util.*;

class Solution {
    public int solve(int[] candies, int k) {
        int best = 0, n = candies.length;
        for (int i = 0; i + k <= n; i++) {
            Set<Integer> kept = new HashSet<>();
            for (int j = 0; j < n; j++) if (j < i || j >= i + k) kept.add(candies[j]);
            best = Math.max(best, kept.size());
        }
        return best;
    }
}
