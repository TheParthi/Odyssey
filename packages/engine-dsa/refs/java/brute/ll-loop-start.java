import java.util.*;

class LNode {
    int val;
    LNode next;

    LNode(int val) {
        this.val = val;
    }
}

class Solution {
    public int solve(int[] values, int pos) {
        int n = values.length;
        LNode[] nodes = new LNode[n];
        for (int i = 0; i < n; i++) nodes[i] = new LNode(values[i]);
        for (int i = 0; i + 1 < n; i++) nodes[i].next = nodes[i + 1];
        if (pos >= 0) nodes[n - 1].next = nodes[pos];
        LNode head = n > 0 ? nodes[0] : null;
        Set<LNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (LNode cur = head; cur != null; cur = cur.next) {
            if (seen.contains(cur)) {
                for (int i = 0; i < n; i++) if (nodes[i] == cur) return i;
            }
            seen.add(cur);
        }
        return -1;
    }
}
