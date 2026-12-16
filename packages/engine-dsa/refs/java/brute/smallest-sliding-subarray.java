import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int windows = nums.length - k + 1;
        int[] out = new int[windows];
        for (int s = 0; s < windows; s++) {
            int[] win = Arrays.copyOfRange(nums, s, s + k);
            int[] sorted = Arrays.copyOf(win, k);
            Arrays.sort(sorted);
            int left = 0;
            while (left < k && win[left] == sorted[left]) left++;
            if (left == k) {
                out[s] = 0;
                continue;
            }
            int right = k - 1;
            while (win[right] == sorted[right]) right--;
            out[s] = right - left + 1;
        }
        return out;
    }
}
