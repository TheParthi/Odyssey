import java.util.*;

class Solution {
    private static class Node { int val; List<Node> nb = new ArrayList<>(); Node(int v) { val = v; } }
    public int[][] solve(int n, int[][] edges) {
        if (n == 0) return new int[0][];
        Node[] nodes = new Node[n];
        for (int v = 0; v < n; v++) nodes[v] = new Node(v);
        for (int[] e : edges) { nodes[e[0]].nb.add(nodes[e[1]]); nodes[e[1]].nb.add(nodes[e[0]]); }
        List<Node> originals = new ArrayList<>();
        originals.add(nodes[0]);
        for (int i = 0; i < originals.size(); i++) {
            for (Node next : originals.get(i).nb) {
                boolean has = false;
                for (Node o : originals) if (o == next) { has = true; break; }
                if (!has) originals.add(next);
            }
        }
        List<Node> copies = new ArrayList<>();
        for (Node cur : originals) copies.add(new Node(cur.val));
        for (int i = 0; i < originals.size(); i++) {
            for (Node next : originals.get(i).nb) {
                int j = 0;
                while (originals.get(j) != next) j++;
                copies.get(i).nb.add(copies.get(j));
            }
        }
        int[][] out = new int[n][];
        int max = -1;
        for (Node cur : copies) {
            out[cur.val] = cur.nb.stream().mapToInt(x -> x.val).toArray();
            max = Math.max(max, cur.val);
        }
        return Arrays.copyOf(out, max + 1);
    }
}
