import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        int[] next = new int[n + 1];
        for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
        next[n] = n > 0 ? 0 : -1;
        int prev = n;
        while (next[prev] != -1 && next[next[prev]] != -1) {
            int a = next[prev], b = next[a];
            next[a] = next[b];
            next[b] = a;
            next[prev] = b;
            prev = a;
        }
        int[] out = new int[n];
        int t = 0;
        for (int q = next[n]; q != -1; q = next[q]) out[t++] = values[q];
        return out;
    }
}
