class Solution {
    private int n, m, count;
    private boolean[] filled;

    public int solve(int n, int m) {
        this.n = n;
        this.m = m;
        filled = new boolean[n * m];
        count = 0;
        place(0);
        return count;
    }

    private void place(int pos) {
        if (pos == n * m) {
            count++;
            return;
        }
        if (filled[pos]) {
            place(pos + 1);
            return;
        }
        int r = pos / m, c = pos % m;
        if (c + 1 < m && !filled[pos + 1]) {
            filled[pos] = filled[pos + 1] = true;
            place(pos + 2);
            filled[pos] = filled[pos + 1] = false;
        }
        if (r + 1 < n) {
            filled[pos] = filled[pos + m] = true;
            place(pos + 1);
            filled[pos] = filled[pos + m] = false;
        }
    }
}
