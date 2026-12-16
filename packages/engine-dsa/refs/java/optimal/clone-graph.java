import java.util.*;

class Solution {
    private static class Node { int val; List<Node> nb = new ArrayList<>(); Node(int v) { val = v; } }
    private final Map<Integer, Node> copies = new HashMap<>();
    private Node clone(Node node) {
        Node c = copies.get(node.val);
        if (c != null) return c;
        c = new Node(node.val);
        copies.put(node.val, c);
        for (Node x : node.nb) c.nb.add(clone(x));
        return c;
    }
    public int[][] solve(int n, int[][] edges) {
        if (n == 0) return new int[0][];
        Node[] nodes = new Node[n];
        for (int v = 0; v < n; v++) nodes[v] = new Node(v);
        for (int[] e : edges) { nodes[e[0]].nb.add(nodes[e[1]]); nodes[e[1]].nb.add(nodes[e[0]]); }
        Node root = clone(nodes[0]);
        int[][] out = new int[n][];
        int max = -1;
        Deque<Node> q = new ArrayDeque<>();
        Set<Integer> seen = new HashSet<>();
        q.add(root); seen.add(root.val);
        while (!q.isEmpty()) {
            Node cur = q.poll();
            out[cur.val] = cur.nb.stream().mapToInt(x -> x.val).toArray();
            max = Math.max(max, cur.val);
            for (Node x : cur.nb) if (seen.add(x.val)) q.add(x);
        }
        return Arrays.copyOf(out, max + 1);
    }
}
