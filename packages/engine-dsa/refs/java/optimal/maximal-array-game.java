import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int n = arr.length;
        long[] d = new long[n];
        for (int i = 0; i < n; i++) d[i] = arr[i];
        for (int len = 2; len <= n; len++) {
            for (int l = 0; l + len - 1 < n; l++) {
                int r = l + len - 1;
                d[l] = Math.max(arr[l] - d[l + 1], arr[r] - d[l]);
            }
        }
        long total = 0;
        for (int x : arr) total += x;
        return (int) ((total + d[0]) / 2);
    }
}
