import java.util.*;

class Solution {
    public String solve(int root, int[] left, int[] right) {
        int n = left.length;
        boolean full = true;
        int maxPos = 0;
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        if (n != 0) stack.push(new int[] { root, 1 });
        while (!stack.isEmpty()) {
            int[] t = stack.pop();
            int u = t[0], p = t[1];
            maxPos = Math.max(maxPos, p);
            if ((left[u] == -1) != (right[u] == -1)) full = false;
            if (left[u] != -1) stack.push(new int[] { left[u], (int) Math.min(2L * p, n + 1) });
            if (right[u] != -1) stack.push(new int[] { right[u], (int) Math.min(2L * p + 1, n + 1) });
        }
        boolean complete = maxPos == n;
        boolean perfect = complete && (n & (n + 1)) == 0;
        return (full ? "YES" : "NO") + " " + (complete ? "YES" : "NO") + " " + (perfect ? "YES" : "NO");
    }
}
