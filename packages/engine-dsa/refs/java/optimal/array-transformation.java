import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] a = arr.clone();
        boolean changed = true;
        while (changed) {
            changed = false;
            int prev = a[0];
            for (int i = 1; i < a.length - 1; i++) {
                int old = a[i];
                if (old < prev && old < a[i + 1]) { a[i]++; changed = true; }
                else if (old > prev && old > a[i + 1]) { a[i]--; changed = true; }
                prev = old;
            }
        }
        return a;
    }
}
