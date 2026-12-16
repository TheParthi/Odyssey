class Solution {
    public int solve(String haystack, String needle) {
        int n = haystack.length(), m = needle.length();
        int[] lps = new int[m];
        int len = 0;
        for (int i = 1; i < m; i++) {
            while (len > 0 && needle.charAt(i) != needle.charAt(len)) len = lps[len - 1];
            if (needle.charAt(i) == needle.charAt(len)) len++;
            lps[i] = len;
        }
        int j = 0;
        for (int i = 0; i < n; i++) {
            while (j > 0 && haystack.charAt(i) != needle.charAt(j)) j = lps[j - 1];
            if (haystack.charAt(i) == needle.charAt(j)) j++;
            if (j == m) return i - m + 1;
        }
        return -1;
    }
}
