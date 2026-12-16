import java.util.*;

class Solution {
    public boolean solve(int[] preorder) {
        Deque<int[]> todo = new ArrayDeque<>();
        todo.push(new int[] { 0, preorder.length });
        while (!todo.isEmpty()) {
            int[] seg = todo.pop();
            int lo = seg[0], hi = seg[1];
            if (lo >= hi) continue;
            int root = preorder[lo];
            int j = lo + 1;
            while (j < hi && preorder[j] < root) j++;
            for (int k = j; k < hi; k++) if (preorder[k] < root) return false;
            todo.push(new int[] { j, hi });
            todo.push(new int[] { lo + 1, j });
        }
        return true;
    }
}
