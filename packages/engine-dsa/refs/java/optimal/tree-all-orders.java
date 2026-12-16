import java.util.*;

class Solution {
    public int[][] solve(TreeNode tree) {
        List<Integer> pre = new ArrayList<>(), ino = new ArrayList<>(), post = new ArrayList<>();
        if (tree != null) {
            Deque<TreeNode> nodes = new ArrayDeque<>();
            Deque<Integer> states = new ArrayDeque<>();
            nodes.push(tree);
            states.push(1);
            while (!nodes.isEmpty()) {
                TreeNode node = nodes.peek();
                int state = states.pop();
                if (state == 1) {
                    pre.add(node.val);
                    states.push(2);
                    if (node.left != null) { nodes.push(node.left); states.push(1); }
                } else if (state == 2) {
                    ino.add(node.val);
                    states.push(3);
                    if (node.right != null) { nodes.push(node.right); states.push(1); }
                } else {
                    post.add(node.val);
                    nodes.pop();
                }
            }
        }
        return new int[][]{
            ino.stream().mapToInt(Integer::intValue).toArray(),
            pre.stream().mapToInt(Integer::intValue).toArray(),
            post.stream().mapToInt(Integer::intValue).toArray()
        };
    }
}
