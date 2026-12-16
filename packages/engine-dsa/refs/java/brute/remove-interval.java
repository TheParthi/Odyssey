import java.util.*;

class Solution {
    public int[][] solve(int[][] intervals, int[] toBeRemoved) {
        int x = toBeRemoved[0], y = toBeRemoved[1];
        List<int[]> res = new ArrayList<>();
        for (int[] iv : intervals) {
            int a = iv[0], b = iv[1];
            Integer start = null;
            for (int t = a; t < b; t++) {
                boolean keep = t < x || t >= y;
                if (keep && start == null) start = t;
                if (!keep && start != null) { res.add(new int[] {start, t}); start = null; }
            }
            if (start != null) res.add(new int[] {start, b});
        }
        return res.toArray(new int[0][]);
    }
}
