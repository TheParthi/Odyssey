class Solution {
    private int n;
    private String[] grid;

    public int solve(int n, String[] grid) {
        this.n = n;
        this.grid = grid;
        return paths(0, 0);
    }

    private int paths(int r, int c) {
        if (r >= n || c >= n) return 0;
        if (grid[r].charAt(c) == '*') return 0;
        if (r == n - 1 && c == n - 1) return 1;
        return (paths(r + 1, c) + paths(r, c + 1)) % 1000000007;
    }
}
