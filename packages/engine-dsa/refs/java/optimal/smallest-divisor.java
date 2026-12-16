import java.util.*;

class Solution {
    public int solve(int[] nums, int limit) {
        int lo = 1, hi = Arrays.stream(nums).max().getAsInt();
        int ans = hi;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            long total = 0;
            for (int v : nums) total += -Math.floorDiv(-v, mid);
            if (total <= limit) { ans = mid; hi = mid - 1; }
            else lo = mid + 1;
        }
        return ans;
    }
}
