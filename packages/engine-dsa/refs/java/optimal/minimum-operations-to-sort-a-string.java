class Solution {
    public int solve(String s) {
        int n = s.length();
        boolean sorted = true;
        char low = s.charAt(0), high = s.charAt(0);
        for (int i = 1; i < n; i++) {
            char c = s.charAt(i);
            if (c < s.charAt(i - 1)) sorted = false;
            if (c < low) low = c;
            if (c > high) high = c;
        }
        if (sorted) return 0;
        if (n == 2) return -1;
        if (s.charAt(0) == low || s.charAt(n - 1) == high) return 1;
        if (s.substring(0, n - 1).indexOf(low) >= 0 || s.substring(1).indexOf(high) >= 0) return 2;
        return 3;
    }
}
