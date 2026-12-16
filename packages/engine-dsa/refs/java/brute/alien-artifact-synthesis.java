class Solution {
    public int solve(String a, String b) {
        int best = 0;
        for (int i = 0; i < a.length(); i++) {
            for (int j = 0; j < b.length(); j++) {
                int rows = a.length() - i, cols = b.length() - j;
                int[][] L = new int[rows + 1][cols + 1];
                for (int x = 1; x <= rows; x++) {
                    for (int y = 1; y <= cols; y++) {
                        if (a.charAt(i + x - 1) == b.charAt(j + y - 1)) L[x][y] = L[x - 1][y - 1] + 1;
                        else L[x][y] = Math.max(L[x - 1][y], L[x][y - 1]);
                        best = Math.max(best, 4 * L[x][y] - x - y);
                    }
                }
            }
        }
        return best;
    }
}
