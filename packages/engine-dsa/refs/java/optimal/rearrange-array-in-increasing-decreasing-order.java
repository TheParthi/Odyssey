import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int n = arr.length, h = n / 2;
        int[] out = arr.clone();
        Arrays.sort(out, 0, h);
        Arrays.sort(out, h, n);
        for (int i = h, j = n - 1; i < j; i++, j--) { int t = out[i]; out[i] = out[j]; out[j] = t; }
        return out;
    }
}
