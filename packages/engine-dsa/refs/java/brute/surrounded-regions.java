import java.util.*;

class Solution {
    public String[][] solve(String[][] board) {
        int rows = board.length, cols = board[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        String[][] b = new String[rows][];
        for (int r = 0; r < rows; r++) b[r] = board[r].clone();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (!board[r][c].equals("O")) continue;
                boolean[][] seen = new boolean[rows][cols];
                seen[r][c] = true;
                ArrayDeque<int[]> queue = new ArrayDeque<>();
                queue.add(new int[] { r, c });
                boolean escapes = false;
                while (!queue.isEmpty() && !escapes) {
                    int[] cur = queue.poll();
                    int y = cur[0], x = cur[1];
                    if (y == 0 || x == 0 || y == rows - 1 || x == cols - 1) escapes = true;
                    for (int[] d : dirs) {
                        int ny = y + d[0], nx = x + d[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && board[ny][nx].equals("O") && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            queue.add(new int[] { ny, nx });
                        }
                    }
                }
                if (!escapes) b[r][c] = "X";
            }
        }
        return b;
    }
}
