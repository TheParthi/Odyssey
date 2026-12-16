import java.util.*;

class DNode {
    int val;
    DNode prev, next;
    DNode(int val) { this.val = val; }
}

class Solution {
    public int[] solve(int[] values) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i]);
            node.next = head;
            if (head != null) head.prev = node;
            head = node;
        }
        DNode cur = head, front = null;
        while (cur != null) {
            DNode back = cur.prev;
            cur.prev = cur.next;
            cur.next = back;
            front = cur;
            cur = cur.prev;
        }
        head = front;
        List<Integer> out = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
