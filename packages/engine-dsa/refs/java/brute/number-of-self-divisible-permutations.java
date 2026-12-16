class Solution {
    int n, count = 0; boolean[] used;
    static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
    void place(int i) {
        if (i > n) { count++; return; }
        for (int v = 1; v <= n; v++) {
            if (!used[v] && gcd(v, i) == 1) { used[v] = true; place(i + 1); used[v] = false; }
        }
    }
    public int solve(int n) { this.n = n; used = new boolean[n + 1]; place(1); return count; }
}
