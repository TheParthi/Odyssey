import java.util.*;

class Solution {
    public int[][] solve(int[][] image, int sr, int sc, int newColor) {
        int old = image[sr][sc];
        int rows = image.length, cols = image[0].length;
        boolean[][] filled = new boolean[rows][cols];
        filled[sr][sc] = true;
        int[][] near = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    if (filled[r][c] || image[r][c] != old) continue;
                    boolean any = false;
                    for (int[] d : near) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && filled[y][x]) { any = true; break; }
                    }
                    if (any) {
                        filled[r][c] = true;
                        changed = true;
                    }
                }
            }
        }
        int[][] out = new int[rows][cols];
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) out[r][c] = filled[r][c] ? newColor : image[r][c];
        return out;
    }
}
