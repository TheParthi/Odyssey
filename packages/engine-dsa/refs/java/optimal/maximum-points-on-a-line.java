import java.util.*;

class Solution {
    private int gcd(int a, int b) { while (b != 0) { int t = a % b; a = b; b = t; } return a; }
    public int solve(int[][] points) {
        int best = 1;
        for (int i = 0; i < points.length; i++) {
            Map<String, Integer> slopes = new HashMap<>();
            for (int j = i + 1; j < points.length; j++) {
                int dx = points[j][0] - points[i][0], dy = points[j][1] - points[i][1];
                int g = gcd(Math.abs(dx), Math.abs(dy));
                dx /= g; dy /= g;
                if (dx < 0 || (dx == 0 && dy < 0)) { dx = -dx; dy = -dy; }
                String key = dx + "/" + dy;
                int c = slopes.getOrDefault(key, 1) + 1;
                slopes.put(key, c);
                best = Math.max(best, c);
            }
        }
        return best;
    }
}
