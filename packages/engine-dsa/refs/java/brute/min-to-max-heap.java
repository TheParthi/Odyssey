import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] h = new int[nums.length];
        int size = 0;
        for (int x : nums) {
            h[size] = x;
            int i = size++;
            while (i > 0 && h[(i - 1) >> 1] < h[i]) {
                int p = (i - 1) >> 1;
                int t = h[p]; h[p] = h[i]; h[i] = t;
                i = p;
            }
        }
        return h;
    }
}
