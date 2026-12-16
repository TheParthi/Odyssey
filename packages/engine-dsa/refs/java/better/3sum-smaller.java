import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int count = 0;
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++) {
                int limit = target - a[i] - a[j];
                int lo = j + 1, hi = a.length;
                while (lo < hi) {
                    int mid = (lo + hi) / 2;
                    if (a[mid] < limit) lo = mid + 1;
                    else hi = mid;
                }
                count += lo - j - 1;
            }
        return count;
    }
}
