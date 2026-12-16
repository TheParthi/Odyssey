class Solution {
    public int solve(int[] nums, long k) {
        int n = nums.length;
        int[] maxQ = new int[n], minQ = new int[n];
        int maxHead = 0, maxTail = 0, minHead = 0, minTail = 0, left = 0;
        long count = 0;
        for (int right = 0; right < n; right++) {
            while (maxTail > maxHead && nums[maxQ[maxTail - 1]] <= nums[right]) maxTail--;
            maxQ[maxTail++] = right;
            while (minTail > minHead && nums[minQ[minTail - 1]] >= nums[right]) minTail--;
            minQ[minTail++] = right;
            while ((long) (nums[maxQ[maxHead]] - (long) nums[minQ[minHead]]) * (right - left + 1) > k) {
                left++;
                if (maxQ[maxHead] < left) maxHead++;
                if (minQ[minHead] < left) minHead++;
            }
            count += right - left + 1;
        }
        return (int) count;
    }
}
