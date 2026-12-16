class Solution {
    public int[] solve(int[] nums, int maximumBit) {
        int limit = 1 << maximumBit;
        int[] answer = new int[nums.length];
        int t = 0;
        for (int len = nums.length; len >= 1; len--) {
            int x = 0;
            for (int i = 0; i < len; i++) x ^= nums[i];
            int bestK = 0;
            for (int k = 0; k < limit; k++) if ((x ^ k) > (x ^ bestK)) bestK = k;
            answer[t++] = bestK;
        }
        return answer;
    }
}
