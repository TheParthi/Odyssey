import java.util.*;

class Solution {
    public int solve(int[][] room) {
        int m = room.length, n = room[0].length;
        int[] dr = {0, 1, 0, -1}, dc = {1, 0, -1, 0};
        boolean[][] clean = new boolean[m][n];
        int r = 0, c = 0, d = 0, count = 0;
        for (int move = 0; move < 4 * m * n; move++) {
            if (!clean[r][c]) {
                clean[r][c] = true;
                count++;
            }
            int nr = r + dr[d], nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && room[nr][nc] == 0) {
                r = nr;
                c = nc;
            } else d = (d + 1) % 4;
        }
        return count;
    }
}
