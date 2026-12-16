import java.util.*;

class Solution {
    public TreeNode solve(TreeNode root) {
        List<TreeNode> nodes = new ArrayList<>();
        List<Integer> vals = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            nodes.add(node);
            vals.add(node.val);
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        for (int i = 0; i < nodes.size(); i++) {
            long s = 0;
            for (int j = 0; j < vals.size(); j++) if (vals.get(j) >= vals.get(i)) s += vals.get(j);
            nodes.get(i).val = (int) s;
        }
        return root;
    }
}
