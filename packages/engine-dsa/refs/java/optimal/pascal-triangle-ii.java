import java.util.*;

class Solution {
    public int[] solve(int r) {
        int[] row = new int[Math.max(r, 1)];
        row[0] = 1;
        long val = 1;
        for (int j = 1; j < r; j++) {
            val = val * (r - j) / j;
            row[j] = (int) val;
        }
        return row;
    }
}
