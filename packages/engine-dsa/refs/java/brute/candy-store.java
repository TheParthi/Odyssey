import java.util.*;

class Solution {
    public int solve(int[] candies, int[] costs) {
        int tags = 0;
        List<Long> prices = new ArrayList<>();
        for (int i = 0; i < candies.length; i++) {
            List<Long> kept = new ArrayList<>();
            for (long c : prices) {
                if (c % costs[i] == 0 && candies[i] % (c / costs[i]) == 0) kept.add(c);
            }
            prices = kept;
            if (prices.isEmpty()) {
                tags++;
                for (int d = 1; d <= candies[i]; d++) {
                    if (candies[i] % d == 0) prices.add((long) costs[i] * d);
                }
            }
        }
        return tags;
    }
}
