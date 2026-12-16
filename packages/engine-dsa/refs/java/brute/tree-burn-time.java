import java.util.*;

class Solution {
    public int solve(TreeNode tree, int start) {
        List<TreeNode> all = new ArrayList<>();
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(tree);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            all.add(node);
            if (node.left != null) queue.add(node.left);
            if (node.right != null) queue.add(node.right);
        }
        Set<TreeNode> burnt = Collections.newSetFromMap(new IdentityHashMap<>());
        for (TreeNode n : all) if (n.val == start) burnt.add(n);
        int time = 0;
        while (burnt.size() < all.size()) {
            Set<TreeNode> next = Collections.newSetFromMap(new IdentityHashMap<>());
            next.addAll(burnt);
            for (TreeNode node : all) {
                if (burnt.contains(node)) {
                    if (node.left != null) next.add(node.left);
                    if (node.right != null) next.add(node.right);
                } else if ((node.left != null && burnt.contains(node.left)) || (node.right != null && burnt.contains(node.right))) {
                    next.add(node);
                }
            }
            burnt = next;
            time++;
        }
        return time;
    }
}
