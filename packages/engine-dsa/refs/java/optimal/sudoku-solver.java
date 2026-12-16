import java.util.*;

class Solution {
    private char[][] b;

    public String[] solve(String[] board) {
        b = new char[board.length][];
        for (int i = 0; i < board.length; i++) b[i] = board[i].toCharArray();
        if (!fill(0)) return new String[0];
        String[] out = new String[b.length];
        for (int i = 0; i < b.length; i++) out[i] = new String(b[i]);
        return out;
    }

    private boolean fits(int r, int c, char d) {
        for (int k = 0; k < 4; k++) {
            if (b[r][k] == d || b[k][c] == d) return false;
            if (b[2 * (r / 2) + k / 2][2 * (c / 2) + k % 2] == d) return false;
        }
        return true;
    }

    private boolean fill(int pos) {
        if (pos == 16) return true;
        int r = pos / 4, c = pos % 4;
        if (b[r][c] != '.') return fill(pos + 1);
        for (char d = '1'; d <= '4'; d++) {
            if (!fits(r, c, d)) continue;
            b[r][c] = d;
            if (fill(pos + 1)) return true;
            b[r][c] = '.';
        }
        return false;
    }
}
