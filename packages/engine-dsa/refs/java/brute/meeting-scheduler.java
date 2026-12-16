class Solution {
    public int[] solve(int[][] slots1, int[][] slots2, int duration) {
        long best = -1;
        for (int[] a : slots1)
            for (int[] b : slots2) {
                int lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]);
                if ((long) hi - lo >= duration && (best == -1 || lo < best)) best = lo;
            }
        if (best == -1) return new int[0];
        return new int[] {(int) best, (int) (best + duration)};
    }
}
