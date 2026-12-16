class Solution {
    public int solve(String s) {
        int best = 0;
        int n = s.length();
        for (int i = 0; i < n; i++) {
            for (int j = i + 2; j <= n; j++) {
                for (int d = i; d < j; d++) {
                    String t = s.substring(i, d) + s.substring(d + 1, j);
                    String rev = new StringBuilder(t).reverse().toString();
                    if (t.equals(rev) && j - i > best) best = j - i;
                }
            }
        }
        return best;
    }
}
