class Solution {
    public int solve(int[] heights) {
        int[] h = heights.clone();
        java.util.Arrays.sort(h);
        int lo = 0, hi = h.length - 1, at = 0, total = 0;
        boolean takeHigh = true;
        while (lo <= hi) {
            int next = takeHigh ? h[hi--] : h[lo++];
            total += (at - next) * (at - next);
            at = next;
            takeHigh = !takeHigh;
        }
        return total;
    }
}
