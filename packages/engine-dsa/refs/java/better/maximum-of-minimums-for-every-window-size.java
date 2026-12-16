import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int n = arr.length;
        int[] ans = new int[n];
        for (int s = 0; s < n; s++) {
            int low = arr[s];
            for (int e = s; e < n; e++) {
                low = Math.min(low, arr[e]);
                ans[e - s] = Math.max(ans[e - s], low);
            }
        }
        return ans;
    }
}
