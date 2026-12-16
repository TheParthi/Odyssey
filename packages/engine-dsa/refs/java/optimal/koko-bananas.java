import java.util.*;

class Solution {
    public int solve(int[] piles, int h) {
        int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
        int ans = hi;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            long hours = 0;
            for (int p : piles) hours += (p + (long) mid - 1) / mid;
            if (hours <= h) { ans = mid; hi = mid - 1; }
            else lo = mid + 1;
        }
        return ans;
    }
}
