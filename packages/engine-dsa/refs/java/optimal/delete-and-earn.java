class Solution {
    public int solve(int[] nums) {
        int top = 0;
        for (int x : nums) top = Math.max(top, x);
        long[] points = new long[top + 1];
        for (int x : nums) points[x] += x;
        long prev = 0, cur = 0;
        for (int v = 1; v <= top; v++) {
            long next = Math.max(cur, prev + points[v]);
            prev = cur;
            cur = next;
        }
        return (int) cur;
    }
}
