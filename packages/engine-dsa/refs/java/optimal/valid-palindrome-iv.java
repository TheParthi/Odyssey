class Solution {
    public boolean solve(String s) {
        int i = 0, j = s.length() - 1, ops = 0;
        while (i < j) {
            if (s.charAt(i) != s.charAt(j)) ops++;
            if (ops > 2) return false;
            i++;
            j--;
        }
        return true;
    }
}
