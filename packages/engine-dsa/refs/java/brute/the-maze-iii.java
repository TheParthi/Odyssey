import java.util.*;

class Solution {
    private int[][] maze;
    private int[] hole;
    private int rows, cols;
    private boolean[][] onPath;
    private long best = Long.MAX_VALUE;
    private String bestPath = "impossible";
    private static final int[][] DIRS = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
    private static final char[] LETTERS = {'d', 'l', 'r', 'u'};

    public String solve(int[][] maze, int[] ball, int[] hole) {
        this.maze = maze;
        this.hole = hole;
        rows = maze.length;
        cols = maze[0].length;
        onPath = new boolean[rows][cols];
        roll(ball[0], ball[1], 0, "");
        return bestPath;
    }

    private void roll(int row, int col, long dist, String path) {
        if (row == hole[0] && col == hole[1]) {
            if (dist < best || (dist == best && path.compareTo(bestPath) < 0)) {
                best = dist;
                bestPath = path;
            }
            return;
        }
        onPath[row][col] = true;
        for (int k = 0; k < 4; k++) {
            int dr = DIRS[k][0], dc = DIRS[k][1];
            int r = row, c = col, steps = 0;
            while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] == 0 && !(r == hole[0] && c == hole[1])) {
                r += dr;
                c += dc;
                steps++;
            }
            if (steps > 0 && !onPath[r][c] && dist + steps <= best) roll(r, c, dist + steps, path + LETTERS[k]);
        }
        onPath[row][col] = false;
    }
}
