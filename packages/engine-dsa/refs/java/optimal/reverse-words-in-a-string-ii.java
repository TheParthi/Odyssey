class Solution {
    static void reverse(String[] a, int lo, int hi) {
        while (lo < hi) {
            String t = a[lo];
            a[lo++] = a[hi];
            a[hi--] = t;
        }
    }

    public String[] solve(String[] s) {
        reverse(s, 0, s.length - 1);
        int start = 0;
        for (int end = 0; end <= s.length; end++) {
            if (end == s.length || s[end].equals(" ")) {
                reverse(s, start, end - 1);
                start = end + 1;
            }
        }
        return s;
    }
}
