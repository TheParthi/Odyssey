import java.util.*;

class Solution {
    private TreeNode findParent(TreeNode cur, TreeNode target) {
        if (cur == null) return null;
        if (cur.left == target || cur.right == target) return cur;
        TreeNode found = findParent(cur.left, target);
        return found != null ? found : findParent(cur.right, target);
    }

    public int[] solve(TreeNode root) {
        List<Integer> lonely = new ArrayList<>();
        Deque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            TreeNode parent = findParent(root, node);
            if (parent != null && (parent.left == null || parent.right == null)) lonely.add(node.val);
            if (node.left != null) queue.add(node.left);
            if (node.right != null) queue.add(node.right);
        }
        int[] out = new int[lonely.size()];
        for (int i = 0; i < out.length; i++) out[i] = lonely.get(i);
        return out;
    }
}
