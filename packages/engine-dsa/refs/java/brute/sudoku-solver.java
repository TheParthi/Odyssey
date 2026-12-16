import java.util.*;

class Solution {
    public String[] solve(String[] board) {
        char[][] b = new char[4][];
        for (int r = 0; r < 4; r++) b[r] = board[r].toCharArray();
        List<int[]> blanks = new ArrayList<>();
        for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++) if (b[r][c] == '.') blanks.add(new int[] { r, c });
        List<int[][]> groups = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            int[][] row = new int[4][], col = new int[4][], box = new int[4][];
            for (int k = 0; k < 4; k++) {
                row[k] = new int[] { i, k };
                col[k] = new int[] { k, i };
                box[k] = new int[] { 2 * (i / 2) + k / 2, 2 * (i % 2) + k % 2 };
            }
            groups.add(row);
            groups.add(col);
            groups.add(box);
        }
        int total = blanks.size();
        long limit = 1L << (2 * total);
        for (long code = 0; code < limit; code++) {
            for (int k = 0; k < total; k++) {
                int[] p = blanks.get(k);
                b[p[0]][p[1]] = (char) ('1' + ((code >> (2 * (total - 1 - k))) & 3));
            }
            boolean ok = true;
            for (int[][] g : groups) {
                Set<Character> s = new HashSet<>();
                for (int[] p : g) s.add(b[p[0]][p[1]]);
                if (s.size() != 4) { ok = false; break; }
            }
            if (ok) {
                String[] out = new String[4];
                for (int r = 0; r < 4; r++) out[r] = new String(b[r]);
                return out;
            }
        }
        return new String[0];
    }
}
