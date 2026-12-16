import java.util.*;

class Solution {
    public int solve(int[][] intervals) {
        int n = intervals.length;
        int[] st = new int[n], en = new int[n];
        for (int k = 0; k < n; k++) { st[k] = intervals[k][0]; en[k] = intervals[k][1]; }
        Arrays.sort(st); Arrays.sort(en);
        int rooms = 0, best = 0, i = 0, j = 0;
        while (i < n) {
            if (st[i] < en[j]) { rooms++; best = Math.max(best, rooms); i++; } else { rooms--; j++; }
        }
        return best;
    }
}
