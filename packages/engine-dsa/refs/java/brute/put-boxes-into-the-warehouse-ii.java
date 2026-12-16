import java.util.*;

class Solution {
    public int solve(int[] boxes, int[] warehouse) {
        int n = warehouse.length;
        Integer[] reach = new Integer[n];
        int[] small = boxes.clone();
        Arrays.sort(small);
        for (int i = 0; i < n; i++) {
            int fromLeft = warehouse[i];
            for (int k = 0; k < i; k++) fromLeft = Math.min(fromLeft, warehouse[k]);
            int fromRight = warehouse[i];
            for (int k = i + 1; k < n; k++) fromRight = Math.min(fromRight, warehouse[k]);
            reach[i] = Math.max(fromLeft, fromRight);
        }
        Arrays.sort(reach, Collections.reverseOrder());
        for (int c = Math.min(small.length, n); c > 0; c--) {
            boolean ok = true;
            for (int k = 0; k < c; k++) if (small[c - 1 - k] > reach[k]) ok = false;
            if (ok) return c;
        }
        return 0;
    }
}
