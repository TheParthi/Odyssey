import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int n = arr.length;
        int[] ans = new int[n];
        for (int k = 1; k <= n; k++) {
            int best = 0;
            for (int s = 0; s + k <= n; s++) {
                int low = arr[s];
                for (int j = s + 1; j < s + k; j++) {
                    if (arr[j] < low) low = arr[j];
                }
                if (low > best) best = low;
            }
            ans[k - 1] = best;
        }
        return ans;
    }
}
