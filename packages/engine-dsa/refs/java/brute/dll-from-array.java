import java.util.*;

class DNode {
    int val;
    DNode prev, next;

    DNode(int val) {
        this.val = val;
    }
}

class Solution {
    public int[] solve(int[] values) {
        DNode head = null;
        for (int v : values) {
            DNode node = new DNode(v);
            if (head == null) head = node;
            else {
                DNode cur = head;
                while (cur.next != null) cur = cur.next;
                cur.next = node;
                node.prev = cur;
            }
        }
        DNode last = null;
        for (DNode cur = head; cur != null; cur = cur.next) last = cur;
        List<Integer> out = new ArrayList<>();
        for (DNode cur = last; cur != null; cur = cur.prev) out.add(cur.val);
        Collections.reverse(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
