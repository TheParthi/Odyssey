import java.util.*;

class Solution {
    private long gcd(long a, long b) { while (b != 0) { long t = a % b; a = b; b = t; } return a; }

    public int solve(int[] candies, int[] costs) {
        int tags = 1;
        long g = (long) candies[0] * costs[0];
        long l = costs[0];
        for (int i = 1; i < candies.length; i++) {
            long ng = gcd(g, (long) candies[i] * costs[i]);
            long nl = l / gcd(l, costs[i]) * costs[i];
            if (ng % nl == 0) { g = ng; l = nl; }
            else { tags++; g = (long) candies[i] * costs[i]; l = costs[i]; }
        }
        return tags;
    }
}
