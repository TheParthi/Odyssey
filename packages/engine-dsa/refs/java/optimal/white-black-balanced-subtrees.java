class Solution {
    public int solve(int[] a, String s) {
        int n = s.length();
        int[] bal = new int[n + 1];
        for (int v = 1; v <= n; v++) bal[v] = s.charAt(v - 1) == 'W' ? 1 : -1;
        int count = 0;
        for (int v = n; v >= 1; v--) {
            if (bal[v] == 0) count++;
            if (v > 1) bal[a[v - 2]] += bal[v];
        }
        return count;
    }
}
