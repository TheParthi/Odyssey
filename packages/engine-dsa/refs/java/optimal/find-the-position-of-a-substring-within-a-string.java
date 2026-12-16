class Solution {
    public int solve(String text, String pattern) {
        int m = pattern.length();
        int[] lps = new int[m];
        int len = 0;
        for (int k = 1; k < m; k++) {
            while (len > 0 && pattern.charAt(k) != pattern.charAt(len)) len = lps[len - 1];
            if (pattern.charAt(k) == pattern.charAt(len)) len++;
            lps[k] = len;
        }
        int j = 0;
        for (int i = 0; i < text.length(); i++) {
            while (j > 0 && text.charAt(i) != pattern.charAt(j)) j = lps[j - 1];
            if (j < m && text.charAt(i) == pattern.charAt(j)) j++;
            if (j == m) return i - m + 1;
        }
        return -1;
    }
}
