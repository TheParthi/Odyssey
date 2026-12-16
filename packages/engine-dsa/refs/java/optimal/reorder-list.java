import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        if (n == 0) return new int[0];
        int[] next = new int[n];
        for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
        int slow = 0, fast = 0;
        while (next[fast] != -1 && next[next[fast]] != -1) { slow = next[slow]; fast = next[next[fast]]; }
        int prev = -1, cur = next[slow];
        next[slow] = -1;
        while (cur != -1) { int after = next[cur]; next[cur] = prev; prev = cur; cur = after; }
        int a = 0, b = prev;
        while (b != -1) {
            int aNext = next[a], bNext = next[b];
            next[a] = b;
            next[b] = aNext;
            a = aNext;
            b = bNext;
        }
        int[] out = new int[n];
        int t = 0;
        for (int q = 0; q != -1; q = next[q]) out[t++] = values[q];
        return out;
    }
}
