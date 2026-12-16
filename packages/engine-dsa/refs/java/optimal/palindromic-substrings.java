class Solution {
    public int solve(String s) {
        int n = s.length(), count = 0;
        for (int c = 0; c < 2 * n - 1; c++) {
            int lo = c / 2, hi = lo + (c % 2);
            while (lo >= 0 && hi < n && s.charAt(lo) == s.charAt(hi)) {
                count++;
                lo--;
                hi++;
            }
        }
        return count;
    }
}
