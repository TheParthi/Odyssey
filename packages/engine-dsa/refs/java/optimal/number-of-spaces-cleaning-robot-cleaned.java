import java.util.*;

class Solution {
    public int solve(int[][] room) {
        int m = room.length, n = room[0].length;
        int[] dr = { 0, 1, 0, -1 };
        int[] dc = { 1, 0, -1, 0 };
        boolean[] seen = new boolean[m * n * 4];
        boolean[] clean = new boolean[m * n];
        int cleaned = 0, r = 0, c = 0, d = 0;
        while (!seen[(r * n + c) * 4 + d]) {
            seen[(r * n + c) * 4 + d] = true;
            if (!clean[r * n + c]) {
                clean[r * n + c] = true;
                cleaned++;
            }
            int nr = r + dr[d], nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && room[nr][nc] == 0) {
                r = nr;
                c = nc;
            } else {
                d = (d + 1) % 4;
            }
        }
        return cleaned;
    }
}
