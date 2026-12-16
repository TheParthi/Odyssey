import java.util.*;

class Solution {
    private boolean isLeaf(TreeNode n) {
        return n.left == null && n.right == null;
    }

    public int[] solve(TreeNode tree) {
        if (tree == null) return new int[0];
        List<TreeNode> all = new ArrayList<>();
        all.add(tree);
        for (TreeNode cur = tree.left; cur != null; cur = cur.left != null ? cur.left : cur.right) all.add(cur);
        ArrayDeque<TreeNode> stack = new ArrayDeque<>();
        stack.push(tree);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (isLeaf(node)) all.add(node);
            if (node.right != null) stack.push(node.right);
            if (node.left != null) stack.push(node.left);
        }
        List<TreeNode> rightEdge = new ArrayList<>();
        for (TreeNode cur = tree.right; cur != null; cur = cur.right != null ? cur.right : cur.left) rightEdge.add(cur);
        Collections.reverse(rightEdge);
        all.addAll(rightEdge);
        Set<TreeNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        List<Integer> out = new ArrayList<>();
        for (TreeNode node : all) {
            if (!seen.add(node)) continue;
            out.add(node.val);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
