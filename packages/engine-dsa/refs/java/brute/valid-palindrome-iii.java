class Solution {
    String s;
    int del(int i, int j) {
        if (i >= j) return 0;
        if (s.charAt(i) == s.charAt(j)) return del(i + 1, j - 1);
        return 1 + Math.min(del(i + 1, j), del(i, j - 1));
    }
    public boolean solve(String s, int k) { this.s = s; return del(0, s.length() - 1) <= k; }
}
