import java.util.*;

class Solution {
    private int n;
    private int[] cols;
    private boolean[] taken;
    private final List<String[]> out = new ArrayList<>();

    private void place(int row) {
        if (row == n) {
            for (int a = 0; a < n; a++)
                for (int b = 0; b < n; b++)
                    if (a != b && Math.abs(cols[a] - cols[b]) == Math.abs(a - b)) return;
            String[] board = new String[n];
            for (int r = 0; r < n; r++) board[r] = ".".repeat(cols[r]) + "Q" + ".".repeat(n - cols[r] - 1);
            out.add(board);
            return;
        }
        for (int c = 0; c < n; c++) {
            if (taken[c]) continue;
            taken[c] = true;
            cols[row] = c;
            place(row + 1);
            taken[c] = false;
        }
    }

    public String[][] solve(int n) {
        this.n = n;
        cols = new int[n];
        taken = new boolean[n];
        place(0);
        return out.toArray(new String[0][]);
    }
}
