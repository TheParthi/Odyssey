import java.util.*;

class RNode {
    int val;
    RNode next, random;

    RNode(int val) {
        this.val = val;
    }
}

class Solution {
    public Result solve(int[] values, int[] randoms) {
        int n = values.length;
        List<RNode> nodes = new ArrayList<>();
        for (int v : values) nodes.add(new RNode(v));
        for (int i = 0; i < n; i++) {
            nodes.get(i).next = i + 1 < n ? nodes.get(i + 1) : null;
            nodes.get(i).random = randoms[i] == -1 ? null : nodes.get(randoms[i]);
        }
        RNode head = nodes.get(0);
        Map<RNode, RNode> map = new IdentityHashMap<>();
        for (RNode cur = head; cur != null; cur = cur.next) map.put(cur, new RNode(cur.val));
        for (RNode cur = head; cur != null; cur = cur.next) {
            RNode copy = map.get(cur);
            copy.next = cur.next == null ? null : map.get(cur.next);
            copy.random = cur.random == null ? null : map.get(cur.random);
        }
        RNode copyHead = map.get(head);
        Map<RNode, Integer> pos = new IdentityHashMap<>();
        int k = 0;
        for (RNode c = copyHead; c != null; c = c.next) pos.put(c, k++);
        Set<RNode> original = Collections.newSetFromMap(new IdentityHashMap<>());
        original.addAll(nodes);
        List<String> clone = new ArrayList<>();
        boolean fresh = true;
        for (RNode c = copyHead; c != null; c = c.next) {
            int r = c.random == null ? -1 : pos.get(c.random);
            clone.add(c.val + "(" + r + ")");
            fresh = fresh && !original.contains(c) && !(c.random != null && original.contains(c.random));
        }
        boolean intact = true;
        for (int i = 0; i < n; i++)
            if (nodes.get(i).next != (i + 1 < n ? nodes.get(i + 1) : null)) intact = false;
        return new Result(clone.toArray(new String[0]), fresh, intact);
    }
}
