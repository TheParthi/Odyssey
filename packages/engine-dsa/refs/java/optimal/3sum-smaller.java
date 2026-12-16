import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int count = 0;
        for (int i = 0; i + 2 < a.length; i++) {
            int j = i + 1, k = a.length - 1;
            while (j < k) {
                if (a[i] + a[j] + a[k] < target) {
                    count += k - j;
                    j++;
                } else {
                    k--;
                }
            }
        }
        return count;
    }
}
