import java.util.*;

class Solution {
    public int[] solve(int[] arr, int k, int x) {
        boolean[] used = new boolean[arr.length];
        int[] out = new int[k];
        for (int r = 0; r < k; r++) {
            int best = -1;
            for (int j = 0; j < arr.length; j++) {
                if (used[j]) continue;
                if (best == -1) { best = j; continue; }
                long dj = Math.abs((long) arr[j] - x), db = Math.abs((long) arr[best] - x);
                if (dj < db || (dj == db && arr[j] < arr[best])) best = j;
            }
            used[best] = true;
            out[r] = arr[best];
        }
        Arrays.sort(out);
        return out;
    }
}
