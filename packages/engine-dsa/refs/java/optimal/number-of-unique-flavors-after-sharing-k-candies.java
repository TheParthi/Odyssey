import java.util.*;

class Solution {
    public int solve(int[] candies, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : candies) count.merge(x, 1, Integer::sum);
        for (int j = 0; j < k; j++) {
            if (count.merge(candies[j], -1, Integer::sum) == 0) count.remove(candies[j]);
        }
        int best = count.size();
        for (int i = k; i < candies.length; i++) {
            if (count.merge(candies[i], -1, Integer::sum) == 0) count.remove(candies[i]);
            count.merge(candies[i - k], 1, Integer::sum);
            best = Math.max(best, count.size());
        }
        return best;
    }
}
