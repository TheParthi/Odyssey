class Solution {
    public String solve(int n, int k) {
        int[] p = new int[n];
        for (int d = 1; d <= n; d++) p[d - 1] = d;
        for (int step = 1; step < k; step++) {
            int i = n - 2;
            while (p[i] > p[i + 1]) i--;
            int j = n - 1;
            while (p[j] < p[i]) j--;
            int t = p[i]; p[i] = p[j]; p[j] = t;
            for (int lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) { t = p[lo]; p[lo] = p[hi]; p[hi] = t; }
        }
        StringBuilder sb = new StringBuilder();
        for (int x : p) sb.append(x);
        return sb.toString();
    }
}
