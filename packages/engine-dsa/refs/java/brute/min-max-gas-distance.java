import java.util.*;

class Solution {
    public double solve(int[] arr, int k) {
        int[] parts = new int[arr.length - 1];
        Arrays.fill(parts, 1);
        for (int s = 0; s < k; s++) {
            int pick = 0;
            for (int i = 1; i < parts.length; i++)
                if ((double) (arr[i + 1] - arr[i]) / parts[i] > (double) (arr[pick + 1] - arr[pick]) / parts[pick]) pick = i;
            parts[pick]++;
        }
        double best = 0;
        for (int i = 0; i < parts.length; i++) best = Math.max(best, (double) (arr[i + 1] - arr[i]) / parts[i]);
        return Math.floor(best * 1e6 + 0.5) / 1e6;
    }
}
