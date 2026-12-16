import java.util.*;

class Solution {
    public int solve(int[] technique1, int[] technique2, int k) {
        int n = technique1.length;
        long total = 0;
        Integer[] gain = new Integer[n];
        for (int i = 0; i < n; i++) {
            total += technique2[i];
            gain[i] = technique1[i] - technique2[i];
        }
        Arrays.sort(gain, Collections.reverseOrder());
        for (int r = 0; r < n; r++) if (r < k || gain[r] > 0) total += gain[r];
        return (int) total;
    }
}
