import java.util.*;

class Solution {
    public int[][] solve(int n) {
        int[][] rows = new int[n][];
        for (int i = 0; i < n; i++) {
            rows[i] = new int[i + 1];
            for (int j = 0; j <= i; j++) {
                long val = 1;
                for (int k = 0; k < j; k++) val = val * (i - k) / (k + 1);
                rows[i][j] = (int) val;
            }
        }
        return rows;
    }
}
