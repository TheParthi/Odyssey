class Solution {
    int[] a;
    int f(int i, int j) {
        if (i > j) return 0;
        int best = 1 + f(i + 1, j);
        if (i + 1 <= j && a[i] == a[i + 1]) best = Math.min(best, 1 + f(i + 2, j));
        for (int k = i + 2; k <= j; k++) if (a[i] == a[k]) best = Math.min(best, f(i + 1, k - 1) + f(k + 1, j));
        return best;
    }
    public int solve(int[] arr) { a = arr; return f(0, arr.length - 1); }
}
