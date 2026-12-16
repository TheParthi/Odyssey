import java.util.*;

class Solution {
    public int[] solve(int rows, int cols, int[][] ops) {
        int[][] grid = new int[rows][cols];
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[] answer = new int[ops.length];
        for (int t = 0; t < ops.length; t++) {
            grid[ops[t][0]][ops[t][1]] = 1;
            boolean[][] seen = new boolean[rows][cols];
            int count = 0;
            for (int i = 0; i < rows; i++) {
                for (int j = 0; j < cols; j++) {
                    if (grid[i][j] == 0 || seen[i][j]) continue;
                    count++;
                    seen[i][j] = true;
                    ArrayDeque<int[]> stack = new ArrayDeque<>();
                    stack.push(new int[] { i, j });
                    while (!stack.isEmpty()) {
                        int[] cur = stack.pop();
                        for (int[] d : dirs) {
                            int ny = cur[0] + d[0], nx = cur[1] + d[1];
                            if (ny < 0 || ny >= rows || nx < 0 || nx >= cols || grid[ny][nx] != 1 || seen[ny][nx]) continue;
                            seen[ny][nx] = true;
                            stack.push(new int[] { ny, nx });
                        }
                    }
                }
            }
            answer[t] = count;
        }
        return answer;
    }
}
