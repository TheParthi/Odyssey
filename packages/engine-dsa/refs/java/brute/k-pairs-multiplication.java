class Solution {
    private int[] nums1, nums2;

    private Long pick(int a, int b, int left) {
        if (left == 0) return 0L;
        Long best = null;
        for (int i = a; nums1.length - i >= left; i++) {
            for (int j = b; nums2.length - j >= left; j++) {
                long here = (long) nums1[i] * nums2[j] + pick(i + 1, j + 1, left - 1);
                if (best == null || here > best) best = here;
            }
        }
        return best;
    }

    public long solve(int[] nums1, int[] nums2, int k) {
        this.nums1 = nums1;
        this.nums2 = nums2;
        return pick(0, 0, k);
    }
}
