import java.util.*;

class Solution {
    public int[] solve(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        List<Integer> right = new ArrayList<>();
        List<TreeNode> order = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        out.add(root.val);
        stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            order.add(node);
            if (node.right != null) stack.push(node.right);
            if (node.left != null) stack.push(node.left);
        }
        for (int k = 1; k < order.size(); k++) {
            TreeNode node = order.get(k);
            boolean onLeft = false;
            for (TreeNode e = root.left; e != null; e = e.left != null ? e.left : e.right) {
                if (e == node) onLeft = true;
            }
            boolean onRight = false;
            for (TreeNode e = root.right; e != null; e = e.right != null ? e.right : e.left) {
                if (e == node) onRight = true;
            }
            if (onLeft || (node.left == null && node.right == null)) out.add(node.val);
            else if (onRight) right.add(node.val);
        }
        Collections.reverse(right);
        out.addAll(right);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
