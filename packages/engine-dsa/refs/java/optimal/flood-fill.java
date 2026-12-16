import java.util.*;

class Solution {
    public int[][] solve(int[][] image, int sr, int sc, int newColor) {
        int old = image[sr][sc];
        if (old == newColor) return image;
        int rows = image.length, cols = image[0].length;
        image[sr][sc] = newColor;
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[]{sr, sc});
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : dirs) {
                int y = cell[0] + d[0], x = cell[1] + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && image[y][x] == old) {
                    image[y][x] = newColor;
                    queue.add(new int[]{y, x});
                }
            }
        }
        return image;
    }
}
