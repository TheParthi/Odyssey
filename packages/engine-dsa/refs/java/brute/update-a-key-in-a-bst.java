import java.util.*;

class Solution {
    static class Node {
        int key;
        Node left, right;
        Node(int k) { key = k; }
    }

    private Node insert(Node node, int k) {
        if (node == null) return new Node(k);
        if (k < node.key) node.left = insert(node.left, k);
        else node.right = insert(node.right, k);
        return node;
    }

    private boolean has(Node node, int k) {
        if (node == null) return false;
        return node.key == k || has(node.left, k) || has(node.right, k);
    }

    private Node remove(Node node, int k) {
        if (k < node.key) node.left = remove(node.left, k);
        else if (k > node.key) node.right = remove(node.right, k);
        else if (node.left == null) return node.right;
        else if (node.right == null) return node.left;
        else {
            Node s = node.right;
            while (s.left != null) s = s.left;
            node.key = s.key;
            node.right = remove(node.right, s.key);
        }
        return node;
    }

    private void walk(Node node, boolean pre, List<String> acc) {
        if (node == null) return;
        if (pre) acc.add(String.valueOf(node.key));
        walk(node.left, pre, acc);
        if (!pre) acc.add(String.valueOf(node.key));
        walk(node.right, pre, acc);
    }

    public String solve(int[] keys, int[][] updates) {
        Node root = null;
        for (int k : keys) root = insert(root, k);
        List<String> out = new ArrayList<>();
        for (int[] u : updates) {
            int a = u[0], b = u[1];
            if (!has(root, a)) out.add("NOT FOUND");
            else if (a != b && has(root, b)) out.add("EXISTS");
            else if (a != b) root = insert(remove(root, a), b);
        }
        List<String> in = new ArrayList<>(), pre = new ArrayList<>();
        walk(root, false, in);
        walk(root, true, pre);
        out.add("INORDER: " + String.join(" ", in));
        out.add("PREORDER: " + String.join(" ", pre));
        return String.join(" | ", out);
    }
}
