import java.util.*;

class Solution {
    public Result solve(Node root) {
        Set<Node> originals = Collections.newSetFromMap(new IdentityHashMap<>());
        Node fresh = cloneTree(root, originals);
        List<Integer> serial = new ArrayList<>();
        boolean shared = false;
        if (fresh != null) {
            serial.add(fresh.val);
            serial.add(null);
            List<Node> again = new ArrayList<>();
            again.add(fresh);
            for (int h = 0; h < again.size(); h++) {
                Node cur = again.get(h);
                shared = shared || originals.contains(cur);
                for (Node kid : cur.children) { serial.add(kid.val); again.add(kid); }
                serial.add(null);
            }
        }
        while (!serial.isEmpty() && serial.get(serial.size() - 1) == null) serial.remove(serial.size() - 1);
        return new Result(serial.toArray(new Integer[0]), !shared);
    }

    private static Node cloneTree(Node node, Set<Node> originals) {
        if (node == null) return null;
        originals.add(node);
        Node copy = new Node(node.val);
        for (Node c : node.children) copy.children.add(cloneTree(c, originals));
        return copy;
    }
}
