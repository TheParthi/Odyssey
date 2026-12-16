import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int top = 0;
        for (int x : arr) top = Math.max(top, x);
        long[] pts = new long[top + 1];
        for (int x : arr) pts[x] += x;
        long prev = 0, cur = 0;
        for (int v = 1; v <= top; v++) { long next = Math.max(cur, prev + pts[v]); prev = cur; cur = next; }
        return (int) cur;
    }
}
