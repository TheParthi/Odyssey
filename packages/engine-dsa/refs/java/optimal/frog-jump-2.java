class Solution {
    public int solve(int[] h) {
        int[] best = new int[h.length];
        for (int i = 1; i < h.length; i++) {
            int cost = Math.max(best[i - 1], Math.abs(h[i] - h[i - 1]));
            if (i >= 2) cost = Math.min(cost, Math.max(best[i - 2], Math.abs(h[i] - h[i - 2])));
            best[i] = cost;
        }
        return best[h.length - 1];
    }
}
