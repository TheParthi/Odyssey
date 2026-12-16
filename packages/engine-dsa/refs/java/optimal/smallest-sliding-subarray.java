import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int cnt = Math.max(0, nums.length - k + 1);
        int[] out = new int[cnt];
        int[] st = new int[Math.max(k, 1)];
        for (int s = 0; s < cnt; s++) {
            int left = s + k, right = s - 1, sp = 0;
            for (int i = s; i < s + k; i++) {
                while (sp > 0 && nums[st[sp - 1]] > nums[i]) left = Math.min(left, st[--sp]);
                st[sp++] = i;
            }
            sp = 0;
            for (int i = s + k - 1; i >= s; i--) {
                while (sp > 0 && nums[st[sp - 1]] < nums[i]) right = Math.max(right, st[--sp]);
                st[sp++] = i;
            }
            out[s] = right > left ? right - left + 1 : 0;
        }
        return out;
    }
}
