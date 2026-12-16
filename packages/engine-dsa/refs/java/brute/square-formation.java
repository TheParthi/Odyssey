class Solution {
    public int solve(int a, int b) {
        return cuts(a, b);
    }

    private int cuts(int w, int h) {
        if (w == h) return 0;
        int best = w * h;
        for (int x = 1; 2 * x <= w; x++) best = Math.min(best, 1 + cuts(x, h) + cuts(w - x, h));
        for (int y = 1; 2 * y <= h; y++) best = Math.min(best, 1 + cuts(w, y) + cuts(w, h - y));
        return best;
    }
}
