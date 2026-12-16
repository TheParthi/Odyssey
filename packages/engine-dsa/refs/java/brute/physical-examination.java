class Solution {
    private int[] h1, h2;

    private int best(int col, int last) {
        if (col == h1.length) return 0;
        int result = best(col + 1, last);
        if (last != 1) result = Math.max(result, h1[col] + best(col + 1, 1));
        if (last != 2) result = Math.max(result, h2[col] + best(col + 1, 2));
        return result;
    }

    public int solve(int[] h1, int[] h2) {
        this.h1 = h1;
        this.h2 = h2;
        return best(0, 0);
    }
}
