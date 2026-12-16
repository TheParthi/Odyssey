class Solution {
    private int[] a;

    private int best(int i) {
        int n = a.length;
        if (i == n) return 0;
        int skip = 1 + best(i + 1);
        int end = i + a[i] + 1;
        if (end > n) return skip;
        return Math.min(skip, best(end));
    }

    public int solve(int[] a) {
        this.a = a;
        return best(0);
    }
}
