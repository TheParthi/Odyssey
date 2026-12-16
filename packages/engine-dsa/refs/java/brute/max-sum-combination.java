import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2, int k) {
        int[] sums = new int[nums1.length * nums2.length];
        int p = 0;
        for (int x : nums1) for (int y : nums2) sums[p++] = x + y;
        Arrays.sort(sums);
        int cnt = Math.min(k, sums.length);
        int[] out = new int[cnt];
        for (int i = 0; i < cnt; i++) out[i] = sums[sums.length - 1 - i];
        return out;
    }
}
