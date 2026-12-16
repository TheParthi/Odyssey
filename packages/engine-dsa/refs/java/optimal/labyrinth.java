import java.util.*;

class Solution {
    public String solve(String[] grid) {
        int rows = grid.length, cols = grid[0].length();
        int[][] mv = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
        char[] let = {'D', 'L', 'R', 'U'};
        int[][] came = new int[rows][cols];
        for (int[] row : came) Arrays.fill(row, -2);
        int sr = -1, sc = -1, gr = -1, gc = -1;
        for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) {
            char ch = grid[i].charAt(j);
            if (ch == 'A' && sr < 0) { sr = i; sc = j; }
            if (ch == 'B' && gr < 0) { gr = i; gc = j; }
        }
        came[sr][sc] = -1;
        ArrayDeque<int[]> q = new ArrayDeque<>();
        q.add(new int[] {sr, sc});
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int d = 0; d < 4; d++) {
                int nr = cur[0] + mv[d][0], nc = cur[1] + mv[d][1];
                if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && grid[nr].charAt(nc) != '#' && came[nr][nc] == -2) {
                    came[nr][nc] = d;
                    q.add(new int[] {nr, nc});
                }
            }
        }
        if (came[gr][gc] == -2) return "";
        StringBuilder sb = new StringBuilder();
        int y = gr, x = gc;
        while (came[y][x] != -1) {
            int d = came[y][x];
            sb.append(let[d]);
            y -= mv[d][0];
            x -= mv[d][1];
        }
        return sb.reverse().toString();
    }
}
