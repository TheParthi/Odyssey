import java.util.*;

class Solution {
    List<int[]> out = new ArrayList<>();
    Deque<Integer> path = new ArrayDeque<>();
    public int[][] solve(TreeNode root, int targetSum) {
        go(root, targetSum);
        return out.toArray(new int[0][]);
    }
    void go(TreeNode n, int left) {
        if (n == null) return;
        path.addLast(n.val);
        left -= n.val;
        if (n.left == null && n.right == null) {
            if (left == 0) out.add(path.stream().mapToInt(Integer::intValue).toArray());
        } else { go(n.left, left); go(n.right, left); }
        path.removeLast();
    }
}
