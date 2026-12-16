import java.util.*;

class Solution {
    public int[] solve(int[] arr, int[] indices) {
        int n = arr.length, size = 0;
        for (int v : arr) size = Math.max(size, v);
        int[] bit = new int[size + 1];
        int[] greater = new int[n];
        for (int i = n - 1; i >= 0; i--) {
            int atMost = 0;
            for (int v = arr[i]; v > 0; v -= v & -v) atMost += bit[v];
            greater[i] = (n - 1 - i) - atMost;
            for (int v = arr[i]; v <= size; v += v & -v) bit[v]++;
        }
        int[] out = new int[indices.length];
        for (int q = 0; q < indices.length; q++) out[q] = greater[indices[q]];
        return out;
    }
}
