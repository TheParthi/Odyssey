class Solution {
    public boolean solve(int n) {
        String sq = String.valueOf((long) n * n);
        String t = String.valueOf(n);
        for (int k = 1; k <= t.length(); k++) {
            if (sq.charAt(sq.length() - k) != t.charAt(t.length() - k)) return false;
        }
        return true;
    }
}
