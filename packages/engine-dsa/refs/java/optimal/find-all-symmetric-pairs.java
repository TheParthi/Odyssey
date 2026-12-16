import java.util.*;

class Solution {
    public int[][] solve(int[][] pairs) {
        Set<Long> seen = new HashSet<>();
        List<int[]> result = new ArrayList<>();
        for (int[] p : pairs) {
            long rev = ((long) p[1] << 32) ^ (p[0] & 0xffffffffL);
            if (seen.contains(rev)) result.add(p);
            seen.add(((long) p[0] << 32) ^ (p[1] & 0xffffffffL));
        }
        return result.toArray(new int[0][]);
    }
}
