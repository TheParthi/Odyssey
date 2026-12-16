class Solution {
    private int[] bit;
    private int n;

    private void flip(long v) {
        if (v > n) return;
        bit[(int) v] = 1 - bit[(int) v];
        flip(2 * v);
        flip(2 * v + 1);
    }

    public int solve(int n, int[] queries) {
        this.n = n;
        bit = new int[n + 1];
        for (int q : queries) flip(q);
        int count = 0;
        for (int v = 1; v <= n; v++) count += bit[v];
        return count;
    }
}
