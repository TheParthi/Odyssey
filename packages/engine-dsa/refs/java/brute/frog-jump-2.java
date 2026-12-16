class Solution {
    private int[] h;

    public int solve(int[] h) {
        this.h = h;
        return worst(h.length - 1);
    }

    private int worst(int i) {
        if (i == 0) return 0;
        int one = Math.max(worst(i - 1), Math.abs(h[i] - h[i - 1]));
        if (i == 1) return one;
        int two = Math.max(worst(i - 2), Math.abs(h[i] - h[i - 2]));
        return Math.min(one, two);
    }
}
