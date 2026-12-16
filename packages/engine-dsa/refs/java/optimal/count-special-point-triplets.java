import java.util.*;

class Solution {
    public int solve(int[][] points) {
        long count = 0;
        for (int[] a : points) {
            Map<Long, Integer> seen = new HashMap<>();
            for (int[] b : points) {
                long dx = b[0] - (long) a[0], dy = b[1] - (long) a[1];
                long d = dx * dx + dy * dy;
                int before = seen.getOrDefault(d, 0);
                count += 2L * before;
                seen.put(d, before + 1);
            }
        }
        return (int) count;
    }
}
