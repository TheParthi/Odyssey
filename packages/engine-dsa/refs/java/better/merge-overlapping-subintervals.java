import java.util.*;

class Solution {
    public int[][] solve(int[][] intervals) {
        int[][] a = intervals.clone();
        Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
        List<int[]> out = new ArrayList<>();
        for (int i = 0; i < a.length; i++) {
            int start = a[i][0], end = a[i][1];
            if (!out.isEmpty() && end <= out.get(out.size() - 1)[1]) continue;
            for (int j = i + 1; j < a.length; j++) { if (a[j][0] <= end) end = Math.max(end, a[j][1]); else break; }
            out.add(new int[] {start, end});
        }
        return out.toArray(new int[0][]);
    }
}
