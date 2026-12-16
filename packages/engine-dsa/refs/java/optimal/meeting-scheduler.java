import java.util.*;

class Solution {
    public int[] solve(int[][] slots1, int[][] slots2, int duration) {
        int[][] a = slots1.clone(), b = slots2.clone();
        Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
        Arrays.sort(b, (x, y) -> Integer.compare(x[0], y[0]));
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            int lo = Math.max(a[i][0], b[j][0]), hi = Math.min(a[i][1], b[j][1]);
            if (hi - lo >= duration) return new int[] { lo, lo + duration };
            if (a[i][1] < b[j][1]) i++; else j++;
        }
        return new int[0];
    }
}
