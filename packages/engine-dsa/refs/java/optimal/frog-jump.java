class Solution {
    public int solve(int[] heights) {
        long prev2 = 0, prev1 = 0;
        for (int i = 1; i < heights.length; i++) {
            long one = prev1 + Math.abs(heights[i] - heights[i - 1]);
            long two = i > 1 ? prev2 + Math.abs(heights[i] - heights[i - 2]) : Long.MAX_VALUE;
            prev2 = prev1;
            prev1 = Math.min(one, two);
        }
        return (int) prev1;
    }
}
