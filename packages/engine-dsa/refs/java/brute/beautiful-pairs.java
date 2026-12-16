class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        int best = -1;
        int[] pair = { 0, 1 };
        for (int i = 0; i < nums1.length; i++) {
            for (int j = i + 1; j < nums1.length; j++) {
                int d = Math.abs(nums1[i] - nums1[j]) + Math.abs(nums2[i] - nums2[j]);
                if (best == -1 || d < best) {
                    best = d;
                    pair = new int[] { i, j };
                }
            }
        }
        return pair;
    }
}
