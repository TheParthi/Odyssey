import java.util.*;

class Solution {
    public int solve(int[] arr) {
        final long MOD = 1_000_000_007L;
        long total = 0;
        for (int i = 0; i < arr.length; i++) {
            long low = arr[i];
            for (int j = i; j < arr.length; j++) {
                low = Math.min(low, arr[j]);
                total = (total + low) % MOD;
            }
        }
        return (int) total;
    }
}
