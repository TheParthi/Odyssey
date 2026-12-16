import java.util.*;

class Solution {
    public int[] solve(int[] nums, int a, int b, int c) {
        int n = nums.length;
        int[] out = new int[n];
        int i = 0, j = n - 1, k = a >= 0 ? n - 1 : 0;
        while (i <= j) {
            int fi = a * nums[i] * nums[i] + b * nums[i] + c;
            int fj = a * nums[j] * nums[j] + b * nums[j] + c;
            if (a >= 0) {
                if (fi >= fj) { out[k] = fi; i++; }
                else { out[k] = fj; j--; }
                k--;
            } else {
                if (fi <= fj) { out[k] = fi; i++; }
                else { out[k] = fj; j--; }
                k++;
            }
        }
        return out;
    }
}
