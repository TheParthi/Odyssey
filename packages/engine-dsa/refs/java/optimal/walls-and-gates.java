import java.util.*;

class Solution {
    public int[][] solve(int[][] rooms) {
        int rows = rooms.length, cols = rooms[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        Deque<int[]> q = new ArrayDeque<>();
        for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) if (rooms[i][j] == 0) q.add(new int[] { i, j });
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int[] d : dirs) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || rooms[nr][nc] != 99) continue;
                rooms[nr][nc] = rooms[cur[0]][cur[1]] + 1;
                q.add(new int[] { nr, nc });
            }
        }
        return rooms;
    }
}
