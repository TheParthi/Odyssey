import java.util.*;

class Solution {
    public int[] solve(int n, int[] fetches) {
        int size = n + fetches.length + 1;
        int[] vals = new int[size + 1];
        int len = n + 1;
        for (int i = 1; i <= n; i++) vals[i] = i;
        int[] tree = new int[size + 1];
        int[] out = new int[fetches.length];
        for (int q = 0; q < fetches.length; q++) {
            int k = fetches[q], lo = 1, hi = len - 1;
            while (lo < hi) {
                int mid = (lo + hi) >> 1, removed = 0;
                for (int j = mid; j > 0; j -= j & -j) removed += tree[j];
                if (mid - removed >= k) hi = mid; else lo = mid + 1;
            }
            int value = vals[lo];
            for (int j = lo; j <= size; j += j & -j) tree[j]++;
            vals[len++] = value;
            out[q] = value;
        }
        return out;
    }
}
