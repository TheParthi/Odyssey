import java.util.*;

class Solution {
    public int solve(int[][] maze, int[] start, int[] destination) {
        int rows = maze.length, cols = maze[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[][] dist = new int[rows][cols];
        for (int[] row : dist) Arrays.fill(row, -1);
        dist[start[0]][start[1]] = 0;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < rows; i++) {
                for (int j = 0; j < cols; j++) {
                    if (dist[i][j] == -1) continue;
                    for (int[] d : dirs) {
                        int r = i, c = j, steps = 0;
                        while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; steps++; }
                        if (dist[r][c] == -1 || dist[i][j] + steps < dist[r][c]) { dist[r][c] = dist[i][j] + steps; changed = true; }
                    }
                }
            }
        }
        return dist[destination[0]][destination[1]];
    }
}
