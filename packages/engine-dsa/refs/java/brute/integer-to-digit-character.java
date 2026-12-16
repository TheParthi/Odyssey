class Solution {
    public String solve(int n) {
        char ch = '0';
        for (int k = 0; k < n; k++) ch = (char) (ch + 1);
        return String.valueOf(ch);
    }
}
