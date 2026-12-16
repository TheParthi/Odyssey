import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int[] cnt = new int[32];
        int cur = 0, left = 0;
        long total = 0;
        for (int right = 0; right < nums.length; right++) {
            cur |= nums[right];
            for (int b = 0; b < 31 && (1 << b) <= nums[right]; b++) if (((nums[right] >> b) & 1) == 1) cnt[b]++;
            while (cur > k) {
                for (int b = 0; b < 31 && (1 << b) <= nums[left]; b++) {
                    if (((nums[left] >> b) & 1) == 1 && --cnt[b] == 0) cur &= ~(1 << b);
                }
                left++;
            }
            total += right - left + 1;
        }
        return (int) total;
    }
}
