import java.util.*;

class Solution {
    public int solve(int height, int[] positions, String directions) {
        TreeMap<Long, Long> change = new TreeMap<>();
        long area = 0, slope = 0, h = height;
        for (int i = 0; i < positions.length; i++) {
            long p = positions[i];
            area += p;
            if (directions.charAt(i) == 'U') {
                slope += 1;
                change.merge(h - p, -2L, Long::sum);
                change.merge(2 * h - p, 2L, Long::sum);
            } else {
                slope -= 1;
                change.merge(p, 2L, Long::sum);
                change.merge(h + p, -2L, Long::sum);
            }
        }
        long best = area, prev = 0;
        for (Map.Entry<Long, Long> e : change.entrySet()) {
            long t = e.getKey();
            area += slope * (t - prev);
            if (area > best) best = area;
            slope += e.getValue();
            prev = t;
        }
        return (int) best;
    }
}
