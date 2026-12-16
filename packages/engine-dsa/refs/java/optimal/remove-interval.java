import java.util.*;

class Solution {
    public int[][] solve(int[][] intervals, int[] toBeRemoved) {
        int x = toBeRemoved[0], y = toBeRemoved[1];
        List<int[]> res = new ArrayList<>();
        for (int[] iv : intervals) {
            int a = iv[0], b = iv[1];
            if (b <= x || a >= y) { res.add(new int[] { a, b }); continue; }
            if (a < x) res.add(new int[] { a, x });
            if (b > y) res.add(new int[] { y, b });
        }
        return res.toArray(new int[0][]);
    }
}
