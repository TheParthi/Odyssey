class Solution {
    String s;
    int longest(int i, int j, char last) {
        if (i >= j) return 0;
        if (s.charAt(i) == s.charAt(j) && s.charAt(i) != last) return 2 + longest(i + 1, j - 1, s.charAt(i));
        return Math.max(longest(i + 1, j, last), longest(i, j - 1, last));
    }
    public int solve(String s) { this.s = s; return longest(0, s.length() - 1, '\0'); }
}
