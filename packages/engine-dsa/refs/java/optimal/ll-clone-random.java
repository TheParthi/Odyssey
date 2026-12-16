import java.util.*;

class RNode {
    int val;
    RNode next, random;
    RNode(int val) { this.val = val; }
}

class Solution {
    public Result solve(int[] values, int[] randoms) {
        int n = values.length;
        RNode[] nodes = new RNode[n];
        for (int i = 0; i < n; i++) nodes[i] = new RNode(values[i]);
        for (int i = 0; i < n; i++) {
            nodes[i].next = i + 1 < n ? nodes[i + 1] : null;
            nodes[i].random = randoms[i] == -1 ? null : nodes[randoms[i]];
        }
        RNode head = nodes[0];
        for (RNode cur = head; cur != null; cur = cur.next.next) {
            RNode copy = new RNode(cur.val);
            copy.next = cur.next;
            cur.next = copy;
        }
        for (RNode cur = head; cur != null; cur = cur.next.next) {
            if (cur.random != null) cur.next.random = cur.random.next;
        }
        RNode copyHead = head.next;
        for (RNode cur = head; cur != null; cur = cur.next) {
            RNode copy = cur.next;
            cur.next = copy.next;
            if (copy.next != null) copy.next = copy.next.next;
        }
        Set<RNode> originals = Collections.newSetFromMap(new IdentityHashMap<>());
        originals.addAll(Arrays.asList(nodes));
        Map<RNode, Integer> pos = new IdentityHashMap<>();
        int k = 0;
        for (RNode c = copyHead; c != null; c = c.next) pos.put(c, k++);
        List<String> clone = new ArrayList<>();
        boolean fresh = true;
        for (RNode c = copyHead; c != null; c = c.next) {
            int r = c.random == null ? -1 : pos.get(c.random);
            clone.add(c.val + "(" + r + ")");
            fresh = fresh && !originals.contains(c) && (c.random == null || !originals.contains(c.random));
        }
        boolean intact = true;
        for (int i = 0; i < n; i++) intact = intact && nodes[i].next == (i + 1 < n ? nodes[i + 1] : null);
        return new Result(clone.toArray(new String[0]), fresh, intact);
    }
}
