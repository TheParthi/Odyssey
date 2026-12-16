import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        int bestRow = -1, bestCount = 0;
        for (int i = 0; i < mat.length; i++) {
            int count = 0;
            for (int v : mat[i]) count += v;
            if (count > bestCount) {
                bestCount = count;
                bestRow = i;
            }
        }
        return bestRow;
    }
}
