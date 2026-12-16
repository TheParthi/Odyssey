import java.util.*;

class Solution {
    public int solve(int[][] dungeon) {
        int m = dungeon.length, n = dungeon[0].length;
        long[] need = new long[n + 1];
        Arrays.fill(need, Long.MAX_VALUE / 4);
        need[n - 1] = 1;
        for (int r = m - 1; r >= 0; r--) {
            for (int c = n - 1; c >= 0; c--) {
                long after = Math.min(need[c], need[c + 1]);
                need[c] = Math.max(1, after - dungeon[r][c]);
            }
        }
        return (int) need[0];
    }
}
