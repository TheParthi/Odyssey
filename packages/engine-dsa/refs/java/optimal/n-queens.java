import java.util.*;

class Solution {
    private final List<String[]> out = new ArrayList<>();
    private int n;
    private int[] cols;
    private boolean[] colUsed, diag, anti;

    public String[][] solve(int n) {
        this.n = n;
        cols = new int[n];
        colUsed = new boolean[n];
        diag = new boolean[2 * n];
        anti = new boolean[2 * n];
        place(0);
        return out.toArray(new String[0][]);
    }

    private void place(int row) {
        if (row == n) {
            String[] board = new String[n];
            for (int r = 0; r < n; r++) {
                char[] line = new char[n];
                Arrays.fill(line, '.');
                line[cols[r]] = 'Q';
                board[r] = new String(line);
            }
            out.add(board);
            return;
        }
        for (int c = 0; c < n; c++) {
            if (colUsed[c] || diag[row - c + n] || anti[row + c]) continue;
            colUsed[c] = diag[row - c + n] = anti[row + c] = true;
            cols[row] = c;
            place(row + 1);
            colUsed[c] = diag[row - c + n] = anti[row + c] = false;
        }
    }
}
