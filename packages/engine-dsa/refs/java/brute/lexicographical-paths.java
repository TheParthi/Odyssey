class Solution {
    private int n;
    private String[] grid;
    private String best;

    public String solve(int n, String[] grid) {
        this.n = n;
        this.grid = grid;
        best = null;
        walk(0, 0, "");
        return best;
    }

    private void walk(int r, int c, String path) {
        String s = path + grid[r].charAt(c);
        if (r == n - 1 && c == n - 1) {
            if (best == null || s.compareTo(best) < 0) best = s;
            return;
        }
        if (r + 1 < n) walk(r + 1, c, s);
        if (c + 1 < n) walk(r, c + 1, s);
    }
}
