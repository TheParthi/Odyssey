import java.util.*;

class Solution {
    public int[] solve(int r) {
        int[] row = new int[r];
        for (int j = 0; j < r; j++) {
            long val = 1;
            for (int i = 0; i < j; i++) val = val * (r - 1 - i) / (i + 1);
            row[j] = (int) val;
        }
        return row;
    }
}
