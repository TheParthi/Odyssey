import java.util.*;

class Solution {
    public int solve(int n, int[] batteries) {
        long total = 0;
        for (int b : batteries) total += b;
        long best = 0;
        for (long t = 1; t <= total / n; t++) {
            long power = 0;
            for (int b : batteries) power += Math.min(b, t);
            if (power >= n * t) best = t;
        }
        return (int) best;
    }
}
