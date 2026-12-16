import java.util.*;

class Solution {
    private void walk(TreeNode node, int depth, List<int[]> seen) {
        if (node == null) return;
        seen.add(new int[] { depth, node.val });
        walk(node.left, depth + 1, seen);
        walk(node.right, depth + 1, seen);
    }

    public int[] solve(TreeNode tree) {
        List<int[]> seen = new ArrayList<>();
        walk(tree, 0, seen);
        int maxDepth = -1;
        for (int[] s : seen) maxDepth = Math.max(maxDepth, s[0]);
        int[] out = new int[maxDepth + 1];
        for (int[] s : seen) out[s[0]] = s[1];
        return out;
    }
}
