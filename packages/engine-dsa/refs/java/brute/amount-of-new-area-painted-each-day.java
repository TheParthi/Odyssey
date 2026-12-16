import java.util.*;

class Solution {
    public int[] solve(int[][] paint) {
        int width = 1;
        for (int[] seg : paint) width = Math.max(width, seg[1]);
        int[] wall = new int[width];
        int[] result = new int[paint.length];
        for (int d = 0; d < paint.length; d++) {
            int fresh = 0;
            for (int x = paint[d][0]; x < paint[d][1]; x++) {
                if (wall[x] == 0) { wall[x] = 1; fresh++; }
            }
            result[d] = fresh;
        }
        return result;
    }
}
