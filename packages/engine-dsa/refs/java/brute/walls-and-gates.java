import java.util.*;

class Solution {
    public int[][] solve(int[][] rooms) {
        int rows = rooms.length, cols = rooms[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        for (int gr = 0; gr < rows; gr++) {
            for (int gc = 0; gc < cols; gc++) {
                if (rooms[gr][gc] != 0) continue;
                boolean[][] seen = new boolean[rows][cols];
                seen[gr][gc] = true;
                List<int[]> queue = new ArrayList<>();
                queue.add(new int[] { gr, gc, 0 });
                for (int head = 0; head < queue.size(); head++) {
                    int[] q = queue.get(head);
                    int r = q[0], c = q[1], d = q[2];
                    if (d < rooms[r][c]) rooms[r][c] = d;
                    for (int[] dd : dirs) {
                        int nr = r + dd[0], nc = c + dd[1];
                        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                        if (rooms[nr][nc] <= 0 || seen[nr][nc]) continue;
                        seen[nr][nc] = true;
                        queue.add(new int[] { nr, nc, d + 1 });
                    }
                }
            }
        }
        return rooms;
    }
}
