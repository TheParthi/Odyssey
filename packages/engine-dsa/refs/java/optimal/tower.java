import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] tops = new int[nums.length];
        int len = 0;
        for (int x : nums) {
            int lo = 0, hi = len;
            while (lo < hi) {
                int mid = (lo + hi) >> 1;
                if (tops[mid] > x) hi = mid; else lo = mid + 1;
            }
            tops[lo] = x;
            if (lo == len) len++;
        }
        return len;
    }
}
