import java.util.*;

class Solution {
    public int[][] solve(int[][] buildings) {
        TreeMap<Integer, long[]> at = new TreeMap<>();
        for (int[] b : buildings) {
            long[] s = at.computeIfAbsent(b[0], x -> new long[2]);
            s[0] += b[2];
            s[1] += 1;
            long[] e = at.computeIfAbsent(b[1], x -> new long[2]);
            e[0] -= b[2];
            e[1] -= 1;
        }
        Integer[] points = at.keySet().toArray(new Integer[0]);
        List<int[]> result = new ArrayList<>();
        long sum = 0, count = 0;
        for (int i = 0; i + 1 < points.length; i++) {
            long[] d = at.get(points[i]);
            sum += d[0];
            count += d[1];
            if (count == 0) continue;
            int avg = (int) Math.floorDiv(sum, count);
            int[] last = result.isEmpty() ? null : result.get(result.size() - 1);
            if (last != null && last[1] == points[i] && last[2] == avg) last[1] = points[i + 1];
            else result.add(new int[] { points[i], points[i + 1], avg });
        }
        return result.toArray(new int[0][]);
    }
}
