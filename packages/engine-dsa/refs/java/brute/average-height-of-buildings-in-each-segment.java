import java.util.*;

class Solution {
    public int[][] solve(int[][] buildings) {
        List<int[]> result = new ArrayList<>();
        if (buildings.length == 0) return new int[0][];
        int lo = Integer.MAX_VALUE, hi = Integer.MIN_VALUE;
        for (int[] b : buildings) {
            lo = Math.min(lo, b[0]);
            hi = Math.max(hi, b[1]);
        }
        for (int x = lo; x < hi; x++) {
            long sum = 0;
            int count = 0;
            for (int[] b : buildings)
                if (b[0] <= x && x < b[1]) {
                    sum += b[2];
                    count++;
                }
            if (count == 0) continue;
            int avg = (int) Math.floorDiv(sum, (long) count);
            int[] last = result.isEmpty() ? null : result.get(result.size() - 1);
            if (last != null && last[1] == x && last[2] == avg) last[1] = x + 1;
            else result.add(new int[] {x, x + 1, avg});
        }
        return result.toArray(new int[0][]);
    }
}
