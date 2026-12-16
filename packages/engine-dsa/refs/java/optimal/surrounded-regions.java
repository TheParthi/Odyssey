import java.util.*;

class Solution {
    public String[][] solve(String[][] board) {
        int rows = board.length, cols = board[0].length;
        String[][] b = new String[rows][];
        for (int r = 0; r < rows; r++) b[r] = board[r].clone();
        boolean[][] safe = new boolean[rows][cols];
        Deque<int[]> stack = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                boolean edge = r == 0 || c == 0 || r == rows - 1 || c == cols - 1;
                if (edge && b[r][c].equals("O")) {
                    safe[r][c] = true;
                    stack.push(new int[]{r, c});
                }
            }
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!stack.isEmpty()) {
            int[] cell = stack.pop();
            for (int[] d : dirs) {
                int y = cell[0] + d[0], x = cell[1] + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && b[y][x].equals("O") && !safe[y][x]) {
                    safe[y][x] = true;
                    stack.push(new int[]{y, x});
                }
            }
        }
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (b[r][c].equals("O") && !safe[r][c]) b[r][c] = "X";
        return b;
    }
}
