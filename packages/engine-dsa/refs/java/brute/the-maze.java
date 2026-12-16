import java.util.*;

class Solution {
    public boolean solve(int[][] maze, int[] start, int[] destination) {
        int rows = maze.length, cols = maze[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean[][] reach = new boolean[rows][cols];
        reach[start[0]][start[1]] = true;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < rows; i++) {
                for (int j = 0; j < cols; j++) {
                    if (!reach[i][j]) continue;
                    for (int[] d : dirs) {
                        int r = i, c = j;
                        while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; }
                        if (!reach[r][c]) { reach[r][c] = true; changed = true; }
                    }
                }
            }
        }
        return reach[destination[0]][destination[1]];
    }
}
