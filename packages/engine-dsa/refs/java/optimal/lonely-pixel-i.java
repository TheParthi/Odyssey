class Solution {
    public int solve(String[] picture) {
        int m = picture.length, n = picture[0].length();
        int[] rows = new int[m], cols = new int[n];
        for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) if (picture[i].charAt(j) == 'B') { rows[i]++; cols[j]++; }
        int lonely = 0;
        for (int i = 0; i < m; i++) for (int j = 0; j < n; j++)
            if (picture[i].charAt(j) == 'B' && rows[i] == 1 && cols[j] == 1) lonely++;
        return lonely;
    }
}
