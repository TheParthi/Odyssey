import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int n = arr.length;
        int[] inc = new int[n], dec = new int[n];
        Arrays.fill(inc, 1);
        Arrays.fill(dec, 1);
        for (int i = 0; i < n; i++)
            for (int j = 0; j < i; j++) if (arr[j] < arr[i]) inc[i] = Math.max(inc[i], inc[j] + 1);
        for (int i = n - 1; i >= 0; i--)
            for (int j = n - 1; j > i; j--) if (arr[j] < arr[i]) dec[i] = Math.max(dec[i], dec[j] + 1);
        int best = 0;
        for (int i = 0; i < n; i++) best = Math.max(best, inc[i] + dec[i] - 1);
        return best;
    }
}
