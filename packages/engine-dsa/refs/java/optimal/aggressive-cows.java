import java.util.*;

class Solution {
    public int solve(int[] stalls, int cows) {
        int[] s = stalls.clone();
        Arrays.sort(s);
        int lo = 1, hi = s[s.length - 1] - s[0];
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int placed = 1, last = s[0];
            for (int i = 1; i < s.length; i++) {
                if (s[i] - last >= mid) { placed++; last = s[i]; }
            }
            if (placed >= cows) lo = mid + 1;
            else hi = mid - 1;
        }
        return hi;
    }
}
